#!/usr/bin/env bash
# Take everything down, saves included. This can't be undone.
set -euo pipefail
STACK="${STACK:-dr-slug}"
REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-1}}"
export AWS_PAGER=""
BUCKET="$(aws cloudformation describe-stacks --region "$REGION" --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='Bucket'].OutputValue" --output text)"
read -r -p "This deletes the game and every save in $BUCKET. Type DELETE to go on: " SURE
[ "$SURE" = "DELETE" ] || { echo "Nothing was deleted."; exit 1; }
aws s3 rm "s3://$BUCKET" --recursive --region "$REGION" --only-show-errors
aws cloudformation delete-stack --region "$REGION" --stack-name "$STACK"
aws cloudformation wait stack-delete-complete --region "$REGION" --stack-name "$STACK"
echo "All gone."
