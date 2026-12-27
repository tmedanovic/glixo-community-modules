# Mail watch *extension*

Watches an inbox for new messages and keeps who sent each one and when it arrived, never the text. The mail service
is an example service, mail.example.test.

- Package: me.mail-watch
- Version: 2.0.0
- License: MIT
- Works with: Glixo 0.9.0 or later
- Listing: example

## Permissions

| Permission | Id | Limits | Why |
|---|---|---|---|
| Web requests | http.client | `mail.example.test` | Asks the mail service for the messages that arrived since the last look. |

## Settings

| Field | Control | Label | Default |
|---|---|---|---|
| First read days | number-input | Days to go back on the first read | `1` |

## Data

### Mail message *record*

One message, without its text. "From" says where each value is in the service's answer.

| Property | Type | From |
|---|---|---|
| Id | text | `id` |
| Sender | text | `from` |
| Received at | time | `receivedAt` |

## Services

### Mail *api*

The one place that talks to the made-up mail service.

- Base address: `https://mail.example.test/api/v1`
- Headers: Accept = `application/json`

### Mail message *source*

Brings the inbox's new messages into Glixo, oldest first, so a read that stops half way loses nothing.

- Record: [Mail message record](#mail-message-record)
- Runs on: Default machine
- Reads: [Mail api](#mail-api) `/inbox/messages`
- With: fields = `id,from,receivedAt`
- Page size: 10, sent as `top`
- Changed since: sent as `since`, read from `receivedAt`
- First read: [First read days](#settings) days back

### Mail *health check*

Says whether the mail service still answers.

- Runs on: Default machine
- Every: 15 minutes

#### Check

```ts
const { status } = await mailApi.get("/health");
if (status !== "ok") return bad("The mail service says " + status);
return good("The mail service answers");
```

## Interface

### Mail *screen*

- Placement: applications
- Icon: mail

#### Messages *table*

- Rows: [Records](#mail-message-source)
- Sort: Received at, newest first
- Empty: No messages yet. New ones show here once the mail service is read.

| Column | Heading |
|---|---|
| Sender | From |
| Received at | Received |
