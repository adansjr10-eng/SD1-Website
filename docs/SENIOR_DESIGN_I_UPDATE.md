# December 2026 portfolio rollout

The December 8 project update uses the December 4 Senior Design I presentation and the updated requirements supplied by Sixth Gear. The repository includes four current SolidWorks views for the portfolio. The original PowerPoint and the separate figure review package are delivered privately.

## Review the website

1. Open the GitHub pull request and its Vercel preview when available. Check Home, Project Overview, Engineering Design, Engineering Calculations, Project Progress and the mobile layout.
2. Check the four Home specification cards. They should read **160 km/h**, **25 kips**, **18.74 kips** and **928 RPM**. The 25-kip value is a design target. The 18.74-kip value is the anticipated testing load.
3. Review and merge the pull request when ready. Vercel builds the production deployment from `main`. If Preview and Production use the same Supabase project, database edits made from either deployment affect that project.

## Prepare the private import

1. In the existing project's Supabase SQL Editor, verify that the October project-content migration is already installed. Apply [the December review migration](../supabase/migrations/202612_sdi_review_import.sql). This adds review metadata to the existing import ledger and registers the review function. Use the existing database, accounts, bucket and permissions.
2. In the updated website, open **Admin workspace**, sign in with an authorized account and expand **Open import preparation**.
3. Load the delivered December JSON bundle under **Load owner brief or private JSON bundle**. Alternatively open the plain-text copy and paste all of it into **Owner brief or reviewed bundle**.
4. Click **Preview draft plan**. Expand the proposed changes to check the old and proposed values. Check which items are new, which match existing content and which need attention. If a matching record is ambiguous or one of its selected fields changed after staging, resolve that explicitly in the Admin workspace before applying an update.
5. Click **Approve private import**. New entries become team-only drafts and updates to existing records stay in the private review plan. If leaving the page before approval, load the same bundle and preview it again to resume. A rerun of the same revision preserves applied edits and deleted imports.

If the bundle download is unavailable, generate both copies from the reviewed checkout after running `npm ci`.

```sh
npx --no-install tsx scripts/prepare-sdi-update.ts
```

Open `private-imports/PBT-SDI-content-review.txt` and paste its contents into the import form.

## Review the figure package

1. Unzip the delivered image package. Read its catalogue for the slide source and rights notes. The `Review-separately` folder contains source, rights or consent items for individual review.
2. After staging the content import, choose **Admin workspace → Upload files**. Choose the package's JSON manifest in **Presentation image manifest (optional)**. In **Choose files**, select the PNGs you want to upload from the `Upload` folders. Folder groups can be uploaded in separate batches using the same manifest.
3. Check the proposed captions and click **Upload to storage**. The manifest populates the caption, category, citation and associated entry when one is listed. Files start as team-only drafts requiring rights review.
4. In **Documents & gallery**, open the edit control beside a figure. Confirm its reuse rights and related record. To share it publicly, set **Visibility** to **Public** and **Publication status** to **Published**. A linked entry also needs to be public and published. Keep the raw final presentation private. Leave any figure with unresolved rights or consent private.
5. For a custom hero or gallery selection, edit the Home presentation entry in **Admin workspace**. Use **Main project image** and **Featured gallery images** to select approved uploaded images. Images linked to the applicable engineering records also appear in their corresponding sections after publication. Use the existing upload editor to add future photos of the received passenger bearings to their December 7 milestone.

## Publish the approved records

1. Use **Apply … staged draft updates** for existing draft records and check the drafts in Admin. Open each record approved for release, choose **Public** and **Published**, then **Save & publish**. Keep nonpublic records team-only.
2. Under **Publish staged updates to existing records**, check the proposed values and the stated audience, select **I approve publication of these changes to the existing audience**, then click **Publish … staged updates**. Each record keeps its current visibility. This action immediately updates the connected Supabase project.
3. Open the public site in a private window. Confirm Home and Project Overview agree, the team video still uses its saved configuration, and the CAD, milestone and analyses display the intended content. Check **Documents & gallery** for approved materials. Open the admin view again to check that private drafts and attachments still appear there.

The pressure estimates use an ideal 7-inch bore. Confirm the actual cylinder, pump, stroke and stack height before freezing the design. Recheck shaft, frame, plates, rods and connections at the 25-kip target and document the FEA load case, fixtures and maximum results. Verify the identities and interfaces of the components received on December 7, and account for starting torque, transmission and support losses before final drive selection.
