---
title: "Progressive Delivery Patterns on AKS with Argo CD"
date: 2026-12-11
author: "Manu B Sreekumari"
categories: [platform-engineering, azure]
tags: [aks, argocd, argo-rollouts, gitops, progressive-delivery]
---

A release can pass a preview check and still fail once it takes live traffic. A delivery pipeline needs a way to return traffic to the working version and keep the failed release out of prod.

This article demonstrates three delivery models using Google’s Online Boutique on two Azure Kubernetes Service (AKS) clusters. One Argo CD instance manages dev and prod. I used the storefront to demonstrate staged deployment, blue-green rollback, and image digest write-back. The lab results come from a shared-branch setup. The final workflow adds a promotion pull request from dev to main.

[View the AKS progressive delivery lab on GitHub](https://github.com/manubalasree/aks-progressive-delivery).

## Delivery models demonstrated

| Delivery model | Tool | What it demonstrates |
| --- | --- | --- |
| Staged dev-to-prod delivery | Argo CD ApplicationSet RollingSync | Sync to dev first and advance to prod when dev is healthy. |
| Blue-green delivery | Argo Rollouts | Check the preview frontend, switch live traffic, and roll back if the active smoke test fails. |
| Image-driven GitOps | Argo CD Image Updater | Watch a GHCR tag and commit its new digest to Git for Argo CD to deploy. |

## Lab setup

I used [Google Cloud’s Online Boutique](https://github.com/GoogleCloudPlatform/microservices-demo), a sample e-commerce application built with microservices, as the workload on both clusters. I provisioned dev and prod with Terraform and Terragrunt. Argo CD runs on dev and manages both clusters. Its ApplicationSet creates `boutique-dev` and `boutique-prod` from the shared `gitops/boutique` directory. Argo Rollouts runs in each cluster to manage that cluster’s frontend traffic.

Each release is smoke-tested twice by loading the storefront and checking the cart. The first test uses the preview Service before the switch. The second uses the active Service after it. Because the two checks are configured separately, I could break just the second one and force a failure after the switch without changing the frontend binary.

## Staged delivery and the dev health gate

This drill demonstrates how the dev health gate keeps a bad release out of prod. I configured the preview smoke test to hit `/broken-cart` and trigger a failure. The rollout stopped earlier, during manifest validation. I put the drill text in the environment variable’s `name` field instead of the `value` of `FRONTEND_MESSAGE`. Argo Rollouts flagged the manifest as `InvalidSpec` before the smoke test ran. Dev was Synced and Degraded. Prod had already compared against that commit, but it stayed Healthy on its previous revision.

![Argo CD shows dev Synced and Degraded while prod remains Healthy and OutOfSync.](../../../assets/images/posts/01-argocd-degraded-dev-holds-prod.png)

*Argo CD shows dev Synced and Degraded while prod remains Healthy and OutOfSync.*

The degraded dev release stayed out of prod. I restored a valid pod template and made sure both checks pointed at `/cart`. The recovery commit, `5a96963`, passed both tests on dev. The active Service moved to ReplicaSet `777db6d8bc`, and the Argo CD UI showed prod’s sync 59 seconds after dev’s. I didn’t rerun the preview failure after recovery. The next drill broke the post-promotion check instead.

![Dev recovery events show successful preview and active smoke tests and promotion to ReplicaSet 777db6d8bc.](../../../assets/images/posts/02-dev-recovery-passes-blue-green-smoke-tests.png)

*Dev recovery events show successful preview and active smoke tests and promotion to ReplicaSet 777db6d8bc.*

## Blue-green promotion and rollback

I chose blue-green for this drill because the active Service selector provides a clear switch point. I could smoke-test the frontend on either side of that switch using Kubernetes Services alone. During the release, both sets of frontend pods need capacity, and the active Service moves all live traffic to the candidate in one step. The frontend in this drill is stateless, which makes switching back straightforward. A release that changes shared data formats or database schemas also needs a plan for compatibility and data recovery.

For commit `3315ff3`, I kept the preview check on `/cart` and changed just the post-promotion route to `/broken-cart`. The preview check passed in 13 seconds, and the post-promotion check failed after 12. The `storefront-and-cart` metric recorded one failure against a limit of zero, and Argo Rollouts reported `RolloutAborted`.

![Dev revision 3 passed pre-promotion at 13 seconds and failed post-promotion at 12 seconds.](../../../assets/images/posts/03-dev-post-promotion-smoke-test-fails.png)

*Dev revision 3 passed pre-promotion at 13 seconds and failed post-promotion at 12 seconds.*

| What I checked | What I observed |
| --- | --- |
| Dev Rollout | The Rollout was marked Degraded after the failed post-promotion check. |
| Dev active Service | The selector returned to stable ReplicaSet `777db6d8bc`. Two replicas were ready. |
| Prod Application | It stayed Healthy, with recovery commit `5a96963` as its last synced revision. |

The active Service and the Rollout status answered different questions. The Service selector showed which pods were receiving traffic. The Degraded status showed that the revision requested in Git had failed. Keeping that failure visible also kept the next RollingSync stage gated.

![Dev Rollout status showing RolloutAborted, Degraded phase, two ready replicas, and stable hash 777db6d8bc.](../../../assets/images/posts/04-dev-rollback-restores-stable-replicaset.png)

*Dev Rollout status after rollback. The candidate is Degraded, while the stable ReplicaSet still has two ready replicas.*

I restored the active check to `/cart` in `929b4ca`. Both apps returned to Healthy and Synced. This time prod’s recorded sync was 41 seconds after dev’s.

![After recovery, dev and prod are both Healthy and Synced. Prod’s recorded sync followed dev’s by 41 seconds.](../../../assets/images/posts/05-argocd-dev-and-prod-healthy-after-recovery.png)

*After recovery, dev and prod are both Healthy and Synced. Prod’s recorded sync followed dev’s by 41 seconds.*

## Image-driven delivery with Git write-back

The failure drill started with a manual Git commit. To exercise the image-to-Git step, I configured Image Updater to watch the mutable GHCR tag `boutique-frontend:lab`. In that run, Image Updater resolved the tag to a digest and wrote it to the Kustomization on `main`. The tag is a convenient pointer for publishing. The digest is the version the deployment can reproduce.

I hit two separate access problems while setting this up. The controller first couldn’t read the package. Once registry access worked, it resolved the digest and then reported that its Git write-back Secret was missing. The registry credential used to publish an image and the repository credential used by Image Updater solve different parts of the flow.

The successful write-back was commit `49618c6`. It added the GHCR repository as `newName` and pinned digest `sha256:e1cbd456…`. I verified that Kustomize rendered the frontend with that digest. This demo stops at the rendered manifest. I didn’t verify the image digest on the running pods.

## Promote a tested digest through a pull request

The lab results above came from the original shared-branch setup. Image Updater wrote to `main`, and RollingSync used dev health to gate prod. The repository now also puts a Git approval step in front of production.

<div class="compact-diagram">

![Image-to-Git flow. Image Updater on dev AKS resolves the GHCR frontend tag to a SHA-256 digest and commits it to kustomization.yaml on the dev branch.](../../../assets/images/posts/06-image-updater-ghcr-digest-to-dev-branch.svg)

</div>

*Image Updater writes the digest to dev. A reviewed pull request promotes that digest to main.*

Image Updater commits the pinned digest to `dev`, and `boutique-dev` tracks that branch. After dev is Synced and Healthy at the exact revision under review, I can open a promotion pull request into `main`. The PR carries the same digest dev tested. If Image Updater advances the branch while the PR is open, I’d revalidate the new head before merging.

`boutique-prod` tracks `main`, so the merge makes the digest eligible for prod sync. RollingSync remains a health gate. To enforce review at the Git layer, protect `main` with a rule that requires pull requests and gives the updater no bypass. The repository contains the branch-based configuration. The screenshots document the earlier shared-branch run, and I did not run the new PR workflow on AKS.

<div class="compact-diagram">

![Dev-to-prod promotion flow. Dev syncs the pinned digest and runs blue-green checks. Failed checks hold promotion. A reviewed PR moves the tested digest to main, where prod sync remains subject to RollingSync.](../../../assets/images/posts/07-dev-to-prod-pull-request-promotion.svg)

</div>

*Dev checks the candidate first. A manual PR merge promotes the tested digest to main, where RollingSync gates the prod sync.*

## What I’d change for production

For production, I’d keep the storefront smoke test and add checks that watch request error rate and latency over a defined window, with enough traffic to make the results meaningful. A smoke test proves the cart path worked once. A window of live metrics can catch a release that degrades under real traffic. Hosting Argo CD on dev was a lab shortcut that made prod’s deployment control plane depend on dev. I’d move Argo CD to a separate management cluster with scoped credentials and keep both Applications in the same ApplicationSet to preserve the RollingSync gate. A dedicated prod Argo CD instance would isolate it further. Promotion across the two instances would then need a separate mechanism, such as a pull request to update the prod manifests after dev passes.

Canary delivery with metric-based analysis is a natural follow-up. In a future post, I’ll send a small share of traffic to the candidate and use error rate and latency over an observation window to decide whether to increase traffic or abort.

## Takeaway

The Service selector tells me which pods are receiving traffic. Rollout status tells me whether the revision requested in Git succeeded. After a rollback, users can still reach the stable version while the failed revision remains visible and the prod gate stays closed.

## Run the lab

The [AKS progressive delivery repository](https://github.com/manubalasree/aks-progressive-delivery#readme) is the companion to this article. It contains the ApplicationSet, blue-green Rollout, smoke tests, and Image Updater configuration. To reproduce the rollback, start from a healthy release and capture three things: the pre- and post-promotion AnalysisRun results, the active Service selector after failure, and prod’s last synced Git revision. Together they show whether the check failed, where traffic went, and whether the candidate reached prod.
