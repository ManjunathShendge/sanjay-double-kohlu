# Adding products from a spreadsheet

You can add many products at once, or change their prices, by filling in a spreadsheet (Excel or Google Sheets) and uploading it on the website's admin panel (Studio). This guide explains how.

**In short:**

1. Fill in your store details once, in **Site settings**.
2. Download the template, fill in one row for each pack size, and save it as a CSV file.
3. Upload it in **Studio → Import sheet**, check the preview, and click **Import**.

---

## Step 1: Fill in your store details (one time only)

Many details are the same for every product: who makes it, where it's from, GST and so on. You enter these **once**, and every product uses them automatically. You never type them in the spreadsheet.

Open **Studio → Site settings** and fill in:

- **FSSAI licence number** (14 digits)
- **Product defaults:**
  - Manufacturer name and address
  - Country of origin
  - Consumer care details (name, address, phone, email)
  - HSN code (optional; a product can go live without one)
  - GST rate
  - Shelf life (in months)
  - How the oil is made (for example, cold-pressed)
  - How to store it

If you change one of these later, every product updates at once.

> **What if one product is different?** For example, ghee has its own HSN code (0405). Open that product in Studio and fill in just the field that differs. Everything else keeps using your store details.

---

## Step 2: Fill in the spreadsheet

### Get the template

Open **Studio → Import sheet** (at the top of the screen), choose **Products**, and click **Download products template**. Open it in Excel or Google Sheets.

**Do not change the headings in the first row.** You can move columns around, but the heading text must stay exactly the same.

### One row for each pack size

If a product comes in 1 L and 5 L, it gets **two rows**. Write the product's **Name** the same way on both rows.

The product details (description, ingredients, photos and so on) only need to be filled in on **one** of those rows. On the other rows, fill in just the size and price columns.

### What goes in each column

**Filled on every row:**

| Column | What to write | Example |
|---|---|---|
| **Name** | The product name customers see. Same on every size of the product. | White Sesame Oil |
| **SKU** | A short code for this pack size. Use capital letters, numbers and hyphens. Every pack size needs its own code. **Once a pack has been sold, never change its code.** | OIL-WSES-1L |
| **Net quantity** | The number printed on the pack. | 1 |
| **Unit** | One of: ml, l, g, kg, pieces | l |
| **Pack type** | One of: bottle, jar, pouch, can, tin, box | bottle |
| **MRP** | The MRP in rupees, with tax. | 550 |
| **Selling price** | The price the customer pays, with tax. It cannot be more than the MRP. | 485 |
| **Shipping weight (g)** | The packed weight in grams, for delivery charges. | 1050 |

**Filled once for each product:**

| Column | What to write | Example |
|---|---|---|
| **Hindi name** | The product name in Hindi. Optional. | सफेद तिल का तेल |
| **Intended use** | One of: food, external (for hair or body), other | food |
| **Collections** | Which section of the shop it belongs in. Separate more than one with a **\|** line. The collection must already exist in Studio. | cold-pressed-oils |
| **Short description** | One or two lines about the product. Up to 300 characters. | Wood-pressed white sesame oil for cooking. |
| **Ingredients** | Needed for food products. | 100% white sesame seeds |
| **Image URLs** | Links to the product photos. Separate more than one with a **\|** line. The first photo becomes the main one. (See "Photos" below.) | https://…/sesame-front.jpg |

### Example: a new product in two sizes

| Name | Hindi name | SKU | Net quantity | Unit | Pack type | MRP | Selling price | Shipping weight (g) | Intended use | Collections | Short description | Ingredients | Image URLs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| White Sesame Oil | सफेद तिल का तेल | OIL-WSES-1L | 1 | l | bottle | 550 | 485 | 1050 | food | cold-pressed-oils | Wood-pressed white sesame oil. | 100% white sesame seeds | https://…/front.jpg |
| White Sesame Oil | | OIL-WSES-5L | 5 | l | can | 2600 | 2350 | 5200 | | | | | |

### Example: changing prices only

To change prices, you only need three columns. Everything else on the product stays as it is.

| Name | SKU | Selling price |
|---|---|---|
| White Sesame Oil | OIL-WSES-1L | 499 |
| Neem Oil | OIL-NEEM-1L | 620 |

---

## Step 3: Save the file

- **Excel:** File → Save As → choose **CSV UTF-8 (Comma delimited)**.
  Choose the one that says **UTF-8**. Plain "CSV" turns Hindi text into question marks.
- **Google Sheets:** File → Download → **Comma-separated values (.csv)**.

---

## Step 4: Upload it

1. Open **Studio → Import sheet** and choose **Products**.
2. Choose how to save the products:
   - **Save as drafts for review (recommended).** Nothing changes on the website until you check each product in Studio and click **Publish**.
   - **Publish complete rows.** Products with all their details go live straight away. Any product missing details is saved as a draft instead.
3. Click **Choose CSV file** and pick your file.
4. **Read the preview.** It lists every product it will add or change, marked **Draft** or **Will publish**.
   If any row has a mistake, it is shown in red with the reason, and **nothing is imported**. Fix it in your spreadsheet, save again and upload it again.
5. Click the **Import** button (for example, "Import 12 items").

---

## Your existing products are safe

- **An empty cell never deletes anything.** If you leave a cell blank, the website keeps what is already there.
- **Pack sizes, photos and collections are only ever added**, never removed. To remove one, do it in Studio.
- **Products are matched by their SKU code**, so if you correct a product's name, it won't create a duplicate.
- **Changes someone is in the middle of making in Studio are never overwritten.**
- **A product missing important details is never put live.** It is saved as a draft instead.

---

## Helpful tips

**Photos**
The photo link must open the picture itself, ending in .jpg, .png or .webp. **Google Drive and Dropbox share links do not work.** Upload the photos somewhere that gives a direct link, or add them to the product in Studio afterwards.
A product without a photo can still go live. Until you add one, the website and app show a "Photo coming soon" image.

**Long numbers in Excel**
Excel changes long numbers like barcodes and FSSAI numbers into something like `1.23E+13`. Before typing them, select the column, right-click → **Format Cells → Text**.

**Prices**
Write prices as plain numbers. `1250` and `₹1,250` both work.

**Collections come first**
Collections are the sections of the shop, like "Cold Pressed Oils". A product can only go into a collection that already exists. To add new collections, use the **Collections** option on the same Import sheet page first, then import products.

**Gift packs and hampers**
These can't be added from the spreadsheet. Create them in Studio.

---

## Adding collections (sections of the shop)

Collections work the same way, with **one row per collection**. On the Import sheet page choose **Collections**, then click **Download collections template**.

| Column | What to write | Example |
|---|---|---|
| **Name** | The collection name customers see. Needed on every row. | Cold Pressed Oils |
| **Collection type** | One of: category, need, campaign. If blank, it's a category. | category |
| **Description** | Shown at the top of the collection page. | Oils pressed slowly to keep their natural aroma. |
| **Image URL** | A direct link to one photo (same rules as product photos). | https://…/cold-pressed.jpg |
| **Menu position** | Lower numbers appear first in the menu. If blank, it goes near the end. | 10 |

Optional extra columns: **Collection slug** (its web address), **Image alt text**, **Show in navigation** (write **no** to keep it out of the menu), **Meta title** and **Meta description**.

---

## Extra columns (only if you need them)

These are **not** in the template. Add a column with the exact heading only when you need it.

| Column | Use it to… |
|---|---|
| **Pack label** | Show a custom size name, like "1 L bottle". |
| **Available for sale** | Write **no** to hide a pack size that's out of stock, **yes** to show it again. |
| **Barcode** | Add the barcode number (format the column as Text first). |
| **Variety** | For example, Gurbandi or Mamra. |
| **Full description** | A longer description. Leave a blank line between paragraphs. |
| **Highlights** | Short selling points, separated by **\|**. For example: Wood pressed \| No preservatives |
| **How to use** | How to use the product. |
| **Certifications** | For example, FSSAI. |
| **Image alt text** | A short description of the photo, read aloud for blind visitors. If blank, the product name is used. |
| **Delivery zones** | Only if the product is delivered to some areas, not all. |
| **Product slug** | To choose the product's web address yourself. Usually not needed. |
| **Meta title** / **Meta description** | How the product appears in Google search results. |
| **Listed weight (g)** | The weight shown in your price list. |
| **Packing charge** | **included** if packing is included in the price. |

**To give one product a different store detail** (for example, ghee's HSN code), you can also add one of these columns and fill it in only for that product. Leave it blank for the rest:

Extraction method · Storage instructions · Manufacturer name · Manufacturer address · Country of origin · FSSAI licence number · HSN code · GST rate (%) · Shelf life (months) · Consumer care
