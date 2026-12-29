#!/usr/bin/env bash
# Put the game on AWS, or update it. Run it again any time. Easiest place: AWS CloudShell, which is already signed in.
#   ./aws/deploy.sh                          put it up
#   ALERT_EMAIL=you@example.com ./aws/deploy.sh   also email you if spending is on track to pass $5 a month
set -euo pipefail
cd "$(dirname "$0")/.."
STACK="${STACK:-dr-slug}"
REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-1}}"
export AWS_PAGER=""
ask() { aws cloudformation describe-stacks --region "$REGION" --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }

echo "Setting up AWS. The first time takes a few minutes."
PARAMS=()
[ -n "${ALERT_EMAIL:-}" ] && PARAMS=(--parameter-overrides "AlertEmail=$ALERT_EMAIL")
aws cloudformation deploy --region "$REGION" --stack-name "$STACK" --template-file aws/template.yaml --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset ${PARAMS[@]+"${PARAMS[@]}"}

BUCKET="$(ask Bucket)"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
cp -r index.html js "$WORK/"
printf "window.SLUG_CLOUD = '/api/save';\n" > "$WORK/js/config.js"   # turns on cloud backup for this copy
echo "Copying the game."
aws s3 sync "$WORK" "s3://$BUCKET/site" --region "$REGION" --delete --cache-control "max-age=300" --only-show-errors
aws cloudfront create-invalidation --distribution-id "$(ask SiteId)" --paths "/*" > /dev/null
echo "Done. Play it at $(ask Address)"
