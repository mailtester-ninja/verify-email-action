# MailTester Ninja email verification for GitHub Actions

Check a release contact or support mailbox before publishing documentation. This action makes one request to [MailTester Ninja](https://mailtester.ninja/api/) and exposes a structured result. It never sends mail or modifies the repository.

## Try a connection test

Create `.github/workflows/check-contact.yml` in your repository. Run it manually from the Actions tab. The reserved address below should give `uncertain` when the service is available.

```yaml
name: Check release contact
on: workflow_dispatch
permissions: {}
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Check one mailbox
        uses: mailtester-ninja/verify-email-action@v1.0.0
        id: mailbox
        with:
          email: test@example.com
      - name: Request correction on explicit rejection
        if: steps.mailbox.outputs.code == 'ko'
        run: exit 1
      - name: Flag uncertainty for manual review
        if: steps.mailbox.outputs.code == 'mb'
        run: echo 'Review the contact before publication.'
```

For production, pin the action to the reviewed commit SHA. Use only inputs from your own trusted workflow and addresses you are authorized to verify. Place private values in repository or environment secrets. The runner can display non-secret inputs. The action sends the address and API key to the MailTester Ninja API over HTTPS and does not print them.

```yaml
        with:
          email: ${{ secrets.RELEASE_EMAIL }}
          key: ${{ secrets.MAILTESTER_KEY }}
```

The optional key defaults to the public free tier (10 calls per IP per day at least 30 seconds apart). A shared runner may have exhausted the allowance. See [free token](https://mailtester.ninja/free-email-verification-api/) and [subscription limits](https://mailtester.ninja/verify-emails-unlimited/).

## Outputs

| status | code | Action outcome |
| --- | --- | --- |
| accepted | ok | Success |
| rejected | ko | Success, let the workflow decide |
| uncertain | mb | Success, review separately |
| invalid_input, configuration_error, rate_limited, unavailable | empty | Failure, no mailbox decision |

A completed check cannot prove consent, inbox ownership or successful delivery. An unavailable service is never reported as a rejected mailbox. No retries. Node 24 runtime with no npm dependencies.

## Development

Run `node --test` on Node 24. Tests simulate the API. Based on the existing [MIT-licensed Node.js example](https://github.com/mailtester-ninja/mailtester-api-examples/tree/main/examples/nodejs). See the [installation guide](https://mailtester.ninja/integrations/github-actions/).
