# Auto-deploy: push to GitHub, the live site updates

Do this once, after the site is online by hand (see `readme.md`).

In the text below, replace `ACCOUNT_ID` (your 12-digit AWS account number), `BUCKET` and `DISTRIBUTION_ID`.

## 1. Let AWS trust GitHub

IAM, Identity providers, Add provider, OpenID Connect.

- Provider URL: `https://token.actions.githubusercontent.com`
- Audience: `sts.amazonaws.com`

## 2. Create a role

IAM, Roles, Create role, **Custom trust policy**. Paste:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:andrewhuynh6@188081946/cloud-learning-website@1519289779:ref:refs/heads/main"
      }
    }
  }]
}
```

The numbers after `@` are your GitHub user ID and the repo ID. Repositories created after July 15, 2026 use this format, so many older tutorials will not work as written.

Name the role `github-deploy-site`. Then add this inline policy, which allows only what a deploy needs:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::BUCKET" },
    { "Effect": "Allow", "Action": ["s3:PutObject", "s3:DeleteObject"], "Resource": "arn:aws:s3:::BUCKET/*" },
    { "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID" }
  ]
}
```

## 3. Tell GitHub where to deploy

In the repo: Settings, Secrets and variables, Actions, **Variables** tab. Add:

| Name | Value |
| --- | --- |
| `AWS_ROLE_ARN` | the role's ARN |
| `AWS_REGION` | your bucket's region, such as `us-west-2` |
| `S3_BUCKET` | the bucket name |
| `DISTRIBUTION_ID` | the CloudFront distribution ID |

## 4. Test it

Actions tab, Deploy site, Run workflow. From then on, any push to `main` that changes `site/` deploys.

`--delete` in the workflow removes bucket files that are not in `site/`, so keep every site file in the repo.
