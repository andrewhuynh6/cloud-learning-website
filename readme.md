# Cloud learning website

**Road to the League:** a pixel-art basketball career game that teaches cloud computing. Right answers get you open shots. Plain HTML, CSS and JavaScript in `site/`, with no build step.

## Start learning

Play the [live game](https://andrewhuynh6.github.io/cloud-learning-website/), or open **Playbook** in the menu for the whole course: six topics, three levels each, with labs and interview practice. No AWS account needed.

| File | What is in it |
| --- | --- |
| `course.js` | The course: chapters, questions, labs, interview answers |
| `visuals.js`, `sky.js` | The moving cloud picture for each lesson page |
| `questions.js` | Extra warm-up questions |
| `game.js` | Career rules: seasons, draft, retirement |
| `app.js`, `app.css` | Screens and menus |
| `court.js`, `sprites.js` | The court, ball physics and pixel art |

The AWS steps below can wait until you finish the lessons.

## Live site (GitHub Pages)

https://andrewhuynh6.github.io/cloud-learning-website/

Turn it on once: make the repo public (GitHub Free needs that for Pages), then Settings, Pages, Source: **GitHub Actions**, then Actions, GitHub Pages, Run workflow. After that, a push that changes `site/` updates the site.

The AWS sections below are for later practice.

## Preview on your Mac

```sh
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000. Press Control-C to stop.

## Before you touch AWS

1. Turn on multi-factor sign-in for the root user, then stop using root for daily work.
2. In Billing and Cost Management, open Budgets and create a monthly cost budget of US$5 with email alerts.
3. In Billing, check your plan type and, on a free plan, its end date.

## Put it online (by hand, once)

1. **S3:** create a bucket with a unique name in a region near you (for Vancouver, `us-west-2` Oregon). Leave "Block all public access" on.
2. Upload the **contents** of `site/`, not the folder, so `index.html` sits at the top of the bucket.
3. **CloudFront:** create a distribution and pick "Single website or app". If asked for a pricing plan, pick pay-as-you-go.
4. Origin type **Amazon S3**, choose your bucket, and keep "Use recommended origin settings". This lets only CloudFront read the bucket.
5. Security protections: choose **not** to enable AWS WAF. It costs extra.
6. After it is created: General tab, Settings, Edit, set **Default root object** to `index.html` (no leading slash).
7. Wait until deploying finishes, then open the `...cloudfront.net` address.

Check: the CloudFront address loads, and the S3 object URL for `index.html` says Access Denied.

## Change something later

```sh
git add .
git commit -m "Describe your change"
git push
```

Once you set up [auto-deploy](auto-deploy.md), a push updates the live site. Until then, upload the changed files to S3 again and create a CloudFront invalidation for `/*`.

## Never commit

Access keys, `.env` files or downloaded credential files.

## Next

Auto-deploy, quizzes and saved scores, then Terraform.
