import base64, json, os, re, secrets
import boto3
from botocore.exceptions import ClientError

s3, BUCKET = boto3.client('s3'), os.environ['BUCKET']
LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'  # no 0, 1, I or O, so a code is easy to read out
CODE, MOST = re.compile('^[2-9A-HJ-NP-Z]{12}$'), 64 * 1024


def reply(status, body=None, code=None):
    out = {'statusCode': status, 'headers': {'content-type': 'application/json', 'cache-control': 'no-store'}, 'body': '' if body is None else json.dumps(body)}
    if code:  # set by the server and hidden from scripts, so the browser keeps it even if it clears the page's own storage
        out['cookies'] = [f'slug={code}; Max-Age=34560000; Path=/api; Secure; HttpOnly; SameSite=Lax']
    return out


def fetch(code):
    try:
        return json.loads(s3.get_object(Bucket=BUCKET, Key=f'saves/{code}.json')['Body'].read())
    except ClientError as e:
        if e.response['Error']['Code'] in ('NoSuchKey', 'AccessDenied', '404', '403'):  # no list permission, so a missing file reads as denied
            return None
        raise


def handler(event, context):
    method, heads = event['requestContext']['http']['method'], event.get('headers') or {}
    cookies = dict(c.split('=', 1) for c in event.get('cookies') or [] if '=' in c)
    typed = re.sub('[^0-9A-Z]', '', heads.get('x-save-code', '').upper())
    code = typed or cookies.get('slug', '')
    save = fetch(code) if CODE.match(code) else None
    if method == 'GET':
        if save is not None:
            return reply(200, {'code': code, 'save': save}, code)
        return reply(404, {'error': 'no such save'}) if typed else reply(204)
    if method != 'PUT':
        return reply(405, {'error': 'use GET or PUT'})
    body = event.get('body') or ''
    raw = base64.b64decode(body) if event.get('isBase64Encoded') else body.encode()
    try:
        data = json.loads(raw) if len(raw) <= MOST else None
    except ValueError:
        data = None
    if not isinstance(data, dict) or not isinstance(data.get('stars'), dict):
        return reply(400, {'error': 'not a save'})
    if save is None:  # only codes we made are ever written to
        code = ''.join(secrets.choice(LETTERS) for _ in range(12))
    s3.put_object(Bucket=BUCKET, Key=f'saves/{code}.json', Body=json.dumps(data, separators=(',', ':')).encode(), ContentType='application/json')
    return reply(200, {'code': code}, code)
