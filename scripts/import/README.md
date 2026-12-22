# Adding works published with permission

```bash
python3 scripts/import/import_export.py export.csv permissions.csv          # dry run, prints a report
python3 scripts/import/import_export.py export.csv permissions.csv --write
```

**export.csv** (or .json, .jsonl): one row per work, from the Poetry.ge database.
Required: `author_path` (`/pages/name`), `author_name`, `work_path` (`/pages/name/poems/12-title`), `title`, `genre`, `text`.
Optional: `published` (0 skips the row), `sharing` (`contact` skips it unless the permission says otherwise).

**permissions.csv**: one row per author whose works may be published.
`author_path`, `basis` (terms, written, heir, contract, own), `granted_by`, `date`, `covers_contact_only` (1 or empty).

Works by anyone not listed are left out and reported. Keep `permissions.csv` out of the repository, since it names people.
`scripts/migrate/build.py` rewrites `content/`, so run this import after it.
