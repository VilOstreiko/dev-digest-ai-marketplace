# Untrusted Markdown

<script>window.__untrusted = 'script'</script>

<img src="x" onerror="window.__untrusted = 'onerror'">

[Click me](javascript:window.__untrusted='link')

![Image](javascript:window.__untrusted='image')

<!-- hidden note -->

Text with an inline <a href="javascript:window.__untrusted='inline'">HTML link</a>.

```mermaid
flowchart LR
  A["<img src=x onerror=window.__untrusted='label'>"] --> B["<script>window.__untrusted='node'</script>"]
  B --> C[Click me]
  click C href "javascript:window.__untrusted='diagram'"
```

```mermaid
flowchart LR
  A --
```
