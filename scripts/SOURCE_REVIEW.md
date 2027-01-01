# Scientific source review

Requests are public GitHub issues. No issue, comment, label, link or attachment triggers a download, code change or deployment. Never paste credentials or a nonpublic URL into an issue or commit. Ask providers who need authentication for their public documentation only.

## Before activation

1. Check the journal and its publisher independently. Compare its official domain, editorial board, contact channel, corrections policy and indexing against the submitted documentation. Confirm the provider's authority. Reject impersonation, advertising, paywalls presented as open access and unverifiable claims of peer review.
2. Review recent and older issues and several full articles across the proposed subjects. Check DOI resolution, dates, authors, research scope, preprint labels, retractions and whether the digest already covers this source. Document the evidence and findings in the issue.
3. Verify free daily access, quotas and explicit rights for metadata reuse. Do not enable a paid plan. The generic connector publishes only metadata and links. Partner abstracts and peer review flags are discarded.
4. Obtain a representative JSON sample from the verified provider. Run the offline command below on a local file with recent articles. Record the sample size, accepted count, excluded records and reasons. This is a technical screen. Scientific credibility and rights require editorial judgment.
5. After the project owner approves the review, add the record to approvedFeeds in scripts/reviewed-feeds.mjs through a reviewed change. Include the issue number, name, website, endpoint, sampleSize, sampleAccepted, written review, approved, editorialChecked, rightsChecked and free flags. Leave unverified sources out. Run npm run check before deployment. The next scheduled collection includes approved entries. To suspend a feed, remove the entry or set approved to false.

    node scripts/review-source.mjs https://journal.example.org /path/to/sample.json

## Supported feed

A free public HTTPS endpoint on the publisher's own origin returns an object with an articles array (1–500 records, up to 2 MB per request). Each record needs a title, date, DOI, isOA set to true, an oaUrl on the same origin, license and type journal-article or preprint. Optional fields are authors and retracted. Only title-based topic matches in the seven-day window are accepted. The collector deduplicates across journals. The daily adapter limits redirects to zero and makes one request per approved host, up to ten additional hosts. Reassess coverage when a feed changes format.

Other formats, authentication, separate API domains or nonpublic endpoints need a source-specific adapter and separate review. Keep any future credentials in GitHub Actions secrets scoped to the collection step. Never put keys in addresses, the public registry, web assets, Android packages, logs or snapshots. Public endpoint names are visible in the public repository.
