# NearImpact Nigeria
Find projects, opportunities and impactmakers near you. Live: https://near-impact-ng.vercel.app

## Run it
    npm install
    copy .env.local.example .env.local   (then fill in your Supabase values)
    npm run dev

More: [Engineering notes](ENGINEERING.md) · [Coding standards](CODING_STANDARDS.md)

## Preparing data for upload
Dashboard > All projects or All opportunities > choose a CSV. Everything arrives as **pending** for an admin to check.

Rules for every file:
- CSV, UTF-8, comma separated, first row is the header exactly as below
- At most 200 rows per file
- Put text containing commas or line breaks in double quotes; write a quote inside it as ""
- `title`: 3 to 150 characters
- `source_url`: the official page, starting with https://
- Re-uploading the same title and source_url is skipped as a duplicate

**projects.csv**

    title,organisation,state,lga,description,source_url

`organisation`, `state` and `lga` are required.

**opportunities.csv**

    title,type,organisation,location,state,reward,closes_on,description,source_url

`type` is one of: fellowship, grant, internship, job, scholarship, training. `closes_on` is YYYY-MM-DD or empty (check Excel has not changed it).

**SDG data** (send to the developer; the dashboard does not upload it)

    sdg_number,goal,latest_nigeria_figure,unit,year,source_name,source_url,short_summary

Pictures are not part of the CSV. Add them in the dashboard, under 100 KB, only if you may use them.

## Prompt for any AI that prepares data
    Prepare a UTF-8 CSV for NearImpact Nigeria using exactly this header: <paste header>.
    Use only real items you can open on an official page, and put that page in source_url.
    Never guess. Leave optional cells empty, and omit a row that lacks a required value.
    Use YYYY-MM-DD dates, at most 200 rows, and quote cells containing commas.
    After the CSV, list what you could not verify.
