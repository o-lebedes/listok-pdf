# Deployment

These instructions cover the official site maintained by SHERUS. The [terms of use](../LICENSE) prohibit third-party hosting.

Build from `main` and publish the contents of `dist/`. The version comes from `package.json`. Serve `.mjs` as JavaScript and `.wasm` as WebAssembly. Relative URLs support deployment to a subdirectory with a trailing slash.

## GitHub Pages

The [workflow](../.github/workflows/pages.yml) installs locked dependencies, builds the site, checks licenses and runs the Chrome tests. Pull requests run checks only.

Select GitHub Actions as the [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Set the repository variable `PAGES_ENABLED` to `true` for automatic deployment from `main`. This also enables manual releases from that branch. No deployment branch is needed.

Configure [listok-pdf.ru](https://listok-pdf.ru) in Pages and with the DNS provider. The workflow leaves DNS, the [custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and HTTPS settings unchanged. Check domain verification and the certificate before release.

## Release checks

- Follow the [build instructions](../README.md). Publish the complete build including `vendor` and `assets`. Keep files from different builds separate.
- Reload the home page and `#tools`. Open the license notices from Help. Check for font and worker errors.
- Open a synthetic PDF, rotate a page, download and reopen the result. To test a deployment, set `TEST_URL` to the site URL with a trailing slash before running `npm test`.
- To roll back, rebuild a known good revision in a clean directory and publish the complete output.
