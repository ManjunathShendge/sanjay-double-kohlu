// Studio tool: import products or collections from a CSV exported from Excel or
// Google Sheets. Every row is checked and previewed before anything is written,
// and the whole sheet is written in one transaction, so a failed import changes nothing.
import { DownloadIcon } from '@sanity/icons/Download'
import { UploadIcon } from '@sanity/icons/Upload'
import { DocumentsIcon } from '@sanity/icons/Documents'
import { Badge, Button, Card, Container, Flex, Heading, Radio, Spinner, Stack, Text } from '@sanity/ui'
import { useRef, useState, type ChangeEvent } from 'react'
import { useClient, type SanityClient } from 'sanity'
import { IntentLink } from 'sanity/router'

import { apiVersion } from '../env'
import { parseCsv, toCsv } from './csv'
import { pendingImageUrls, planHasErrors, planImport, type ExistingData, type ImportMode, type ImportPlan, type PlannedDocument } from './plan'
import { PRODUCT_DEFAULTS_QUERY, type ProductDefaults } from '../productDefaults'
import { sheetColumns, templateColumns, type SheetColumn, type SheetKind } from './sheet-format'

const KIND_LABEL: Record<SheetKind, string> = { product: 'Products', collection: 'Collections' }

type Status =
  | { step: 'idle' }
  | { step: 'checking' }
  | { step: 'ready'; fileName: string; table: string[][]; plan: ImportPlan }
  | { step: 'importing'; message: string }
  | { step: 'done'; written: PlannedDocument[]; warnings: string[] }
  | { step: 'failed'; message: string }

async function loadExisting(client: SanityClient, kind: SheetKind, imageUrls: string[]): Promise<ExistingData> {
  const [documents, collections, zones, assets, settings] = await Promise.all([
    client.fetch(`*[_type == $kind]`, { kind }),
    client.fetch(`*[_type == "collection"]{_id, title, "slug": slug.current}`),
    client.fetch(`*[_type == "deliveryZone"]{_id, name}`),
    imageUrls.length
      ? client.fetch<{ _id: string; url: string }[]>(`*[_type == "sanity.imageAsset" && source.id in $urls]{_id, "url": source.id}`, { urls: imageUrls })
      : Promise.resolve([]),
    client.fetch<{ defaults: ProductDefaults | null; fssai: string | null } | null>(`{ "defaults": ${PRODUCT_DEFAULTS_QUERY}, "fssai": *[_id == "siteSettings"][0].fssaiLicence }`),
  ])
  return {
    documents, collections, zones, images: new Map(assets.map((a) => [a.url, a._id])),
    defaults: settings?.defaults, storeFssai: settings?.fssai,
  }
}

/** Plans twice: the first pass finds the image URLs, the second knows which are already uploaded. */
async function buildPlan(client: SanityClient, kind: SheetKind, table: string[][], mode: ImportMode, imagesResolved = false, uploaded = new Map<string, string>()) {
  const firstPass = planImport(kind, table, await loadExisting(client, kind, []), { mode })
  const existing = await loadExisting(client, kind, pendingImageUrls(firstPass))
  for (const [url, id] of uploaded) existing.images.set(url, id)
  return planImport(kind, table, existing, { mode, imagesResolved })
}

async function uploadImage(client: SanityClient, url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const blob = await response.blob()
  if (!blob.type.startsWith('image/')) throw new Error('not an image')
  const filename = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'image')
  const asset = await client.assets.upload('image', blob, { filename, source: { name: 'sheet-import', id: url, url } })
  return asset._id
}

function downloadTemplate(kind: SheetKind) {
  // The byte-order mark makes Excel open the file as UTF-8, keeping Hindi text intact.
  const csv = '﻿' + toCsv([templateColumns(kind).map((column) => column.header)])
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = `${kind}-import-template.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

export function ImportTool() {
  const client = useClient({ apiVersion }).withConfig({ perspective: 'raw', useCdn: false })
  const [kind, setKind] = useState<SheetKind>('product')
  const [mode, setMode] = useState<ImportMode>('draft')
  const [status, setStatus] = useState<Status>({ step: 'idle' })
  const [showGuide, setShowGuide] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  async function check(fileName: string, table: string[][], nextKind = kind, nextMode = mode) {
    setStatus({ step: 'checking' })
    try {
      setStatus({ step: 'ready', fileName, table, plan: await buildPlan(client, nextKind, table, nextMode) })
    } catch (error) {
      setStatus({ step: 'failed', message: `Could not read the current catalog: ${(error as Error).message}` })
    }
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (/\.xlsx?$/i.test(file.name)) {
      setStatus({ step: 'failed', message: 'This is an Excel file. In Excel choose File > Save As > "CSV UTF-8 (Comma delimited)", then upload the .csv file.' })
      return
    }
    await check(file.name, parseCsv(await file.text()))
  }

  async function runImport(table: string[][]) {
    try {
      setStatus({ step: 'importing', message: 'Checking the catalog again…' })
      const preview = await buildPlan(client, kind, table, mode)
      const urls = pendingImageUrls(preview)
      const uploaded = new Map<string, string>()
      for (const [index, url] of urls.entries()) {
        setStatus({ step: 'importing', message: `Uploading image ${index + 1} of ${urls.length}…` })
        try { uploaded.set(url, await uploadImage(client, url)) } catch { /* reported by the final plan */ }
      }

      setStatus({ step: 'importing', message: 'Saving…' })
      const plan = await buildPlan(client, kind, table, mode, true, uploaded)
      if (planHasErrors(plan)) return setStatus({ step: 'ready', fileName: 'the sheet', table, plan })
      const changes = plan.documents.filter((doc) => doc.action !== 'unchanged')
      const transaction = client.transaction()
      for (const doc of changes) transaction.createOrReplace(doc.document)
      if (changes.length) await transaction.commit({ visibility: 'sync' })
      setStatus({ step: 'done', written: changes, warnings: plan.documents.flatMap((doc) => doc.warnings.map((w) => `${doc.title}: ${w}`)) })
    } catch (error) {
      setStatus({ step: 'failed', message: `Nothing was imported. ${(error as Error).message}` })
    }
  }

  const busy = status.step === 'checking' || status.step === 'importing'

  return (
    <Container width={3} padding={4} paddingY={5}>
      <Stack gap={5}>
        <Stack gap={3}>
          <Heading as="h1" size={3}>Import from a sheet</Heading>
          <Text muted size={2}>
            Add or update products and collections from Excel or Google Sheets. Blank cells keep the current value, so nothing already in the catalog is erased.
          </Text>
        </Stack>

        <Card padding={4} radius={3} border>
          <Stack gap={4}>
            <Text weight="semibold">1. What are you importing?</Text>
            <Flex gap={4} wrap="wrap">
              {(['product', 'collection'] as const).map((value) => (
                <Flex as="label" key={value} align="center" gap={2}>
                  <Radio checked={kind === value} disabled={busy} onChange={() => { setKind(value); setStatus({ step: 'idle' }) }} />
                  <Text>{KIND_LABEL[value]}</Text>
                </Flex>
              ))}
            </Flex>
            <Flex gap={2} wrap="wrap">
              <Button icon={DownloadIcon} mode="ghost" text={`Download ${KIND_LABEL[kind].toLowerCase()} template`} onClick={() => downloadTemplate(kind)} />
              <Button icon={DocumentsIcon} mode="bleed" text={showGuide ? 'Hide column guide' : 'Show column guide'} onClick={() => setShowGuide(!showGuide)} />
            </Flex>
            {showGuide && <ColumnGuide kind={kind} />}
            <Text muted size={1}>
              {kind === 'product'
                ? 'One row per size: repeat the Name on each size row, and product details can go on any one of those rows. Manufacturer, consumer care, HSN, GST and other shared details come from Site settings > Product defaults. Import collections first, then products.'
                : 'One row per collection.'}
            </Text>
          </Stack>
        </Card>

        <Card padding={4} radius={3} border>
          <Stack gap={4}>
            <Text weight="semibold">2. How should it be saved?</Text>
            <Stack gap={3}>
              {([
                ['draft', 'Save as drafts for review (recommended)', 'Nothing changes on the website until each item is published in the Studio.'],
                ['publish', 'Publish complete rows', 'Items with every required field go live at once. Incomplete items and items with unsaved Studio edits are saved as drafts.'],
              ] as const).map(([value, title, help]) => (
                <Flex as="label" key={value} gap={2}>
                  <Radio checked={mode === value} disabled={busy} onChange={() => {
                    setMode(value)
                    if (status.step === 'ready') void check(status.fileName, status.table, kind, value)
                  }} />
                  <Stack gap={2}><Text>{title}</Text><Text muted size={1}>{help}</Text></Stack>
                </Flex>
              ))}
            </Stack>
          </Stack>
        </Card>

        <Card padding={4} radius={3} border>
          <Stack gap={4}>
            <Text weight="semibold">3. Upload the sheet</Text>
            <Text muted size={1}>Excel: File &gt; Save As &gt; CSV UTF-8 (Comma delimited). Google Sheets: File &gt; Download &gt; Comma-separated values (.csv).</Text>
            <input ref={fileInput} type="file" accept=".csv,.tsv,.txt,text/csv" hidden onChange={onFile} />
            <Flex><Button icon={UploadIcon} tone="primary" text="Choose CSV file" disabled={busy} onClick={() => fileInput.current?.click()} /></Flex>
          </Stack>
        </Card>

        {busy && (
          <Flex align="center" gap={3}><Spinner muted /><Text muted>{status.step === 'importing' ? status.message : 'Checking the sheet…'}</Text></Flex>
        )}
        {status.step === 'failed' && <Card padding={4} radius={3} tone="critical"><Text>{status.message}</Text></Card>}
        {status.step === 'ready' && <Preview plan={status.plan} fileName={status.fileName} onImport={() => runImport(status.table)} />}
        {status.step === 'done' && <Done written={status.written} warnings={status.warnings} />}
      </Stack>
    </Container>
  )
}

function ColumnGuide({ kind }: { kind: SheetKind }) {
  const columns = sheetColumns[kind]
  return (
    <Card radius={2} tone="transparent" border overflow="auto">
      <Stack>
        <GuideSection title="Columns in the template" columns={columns.filter((c) => c.inTemplate)} />
        <GuideSection title="Optional columns: add them only when needed" columns={columns.filter((c) => !c.inTemplate && !c.storeDefault)} />
        {kind === 'product' && (
          <GuideSection
            title="Store defaults: add only for products that differ"
            note="Every product uses Site settings > Product defaults for these. Add a column only to give some products a different value."
            columns={columns.filter((c) => c.storeDefault)}
          />
        )}
      </Stack>
    </Card>
  )
}

function GuideSection({ title, note, columns }: { title: string; note?: string; columns: SheetColumn[] }) {
  return (
    <>
      <Card padding={3} tone="primary" borderBottom>
        <Stack gap={2}><Text weight="semibold" size={1}>{title}</Text>{note && <Text muted size={1}>{note}</Text>}</Stack>
      </Card>
      {columns.map((column) => (
        <Card key={column.key} padding={3} borderBottom>
          <Stack gap={2}>
            <Flex gap={2} align="center" wrap="wrap">
              <Text weight="semibold" size={1}>{column.header}</Text>
              {column.required === 'always' && <Badge tone="critical">Every row</Badge>}
              {column.required === 'new' && <Badge tone="caution">Needed to publish</Badge>}
              {column.level === 'size' && <Badge>Per size</Badge>}
            </Flex>
            <Text muted size={1}>{column.help}</Text>
            <Text muted size={1}>Example: <code>{column.example}</code></Text>
          </Stack>
        </Card>
      ))}
    </>
  )
}

function Preview({ plan, fileName, onImport }: { plan: ImportPlan; fileName: string; onImport: () => void }) {
  const hasErrors = planHasErrors(plan)
  const count = (action: PlannedDocument['action']) => plan.documents.filter((doc) => doc.action === action).length
  const toWrite = count('create') + count('update')
  const sorted = [...plan.documents].sort((a, b) => b.errors.length - a.errors.length)

  return (
    <Stack gap={4}>
      <Card padding={4} radius={3} tone={hasErrors ? 'critical' : 'positive'} border>
        <Stack gap={3}>
          <Text weight="semibold">{fileName}</Text>
          <Text size={1}>
            {count('create')} new · {count('update')} updated · {count('unchanged')} unchanged
            {hasErrors && ' · Fix the problems below, save the sheet and upload it again. Nothing has been imported.'}
          </Text>
          {plan.sheetErrors.map((error) => <Text key={error} size={1}>{error}</Text>)}
          {plan.ignoredHeaders.length > 0 && (
            <Text size={1} muted>These columns are not recognised and will be ignored: {plan.ignoredHeaders.join(', ')}</Text>
          )}
          <Flex>
            <Button tone="primary" disabled={hasErrors || toWrite === 0} onClick={onImport}
              text={toWrite === 0 ? 'Nothing to import' : `Import ${toWrite} ${toWrite === 1 ? 'item' : 'items'}`} />
          </Flex>
        </Stack>
      </Card>

      {sorted.map((doc) => (
        <Card key={doc.slug} padding={4} radius={3} border tone={doc.errors.length ? 'critical' : 'default'}>
          <Stack gap={3}>
            <Flex gap={2} align="center" wrap="wrap">
              <Text weight="semibold">{doc.title}</Text>
              <Badge tone={doc.action === 'create' ? 'positive' : doc.action === 'update' ? 'primary' : 'default'}>
                {doc.action === 'create' ? 'New' : doc.action === 'update' ? 'Update' : 'No changes'}
              </Badge>
              {doc.action !== 'unchanged' && <Badge tone={doc.target === 'published' ? 'positive' : 'caution'}>{doc.target === 'published' ? 'Will publish' : 'Draft'}</Badge>}
              <Text muted size={1}>{doc.slug} · row {doc.rows.join(', ')}</Text>
            </Flex>
            {doc.errors.map((error) => <Text key={error} size={1}>✕ {error}</Text>)}
            {doc.warnings.map((warning) => <Text key={warning} size={1} muted>! {warning}</Text>)}
            {doc.missing.length > 0 && <Text size={1} muted>Still needed before publishing: {doc.missing.join('; ')}</Text>}
            {doc.pendingImages.length > 0 && <Text size={1} muted>{doc.pendingImages.length} image(s) will be downloaded.</Text>}
          </Stack>
        </Card>
      ))}
    </Stack>
  )
}

function Done({ written, warnings }: { written: PlannedDocument[]; warnings: string[] }) {
  const drafts = written.filter((doc) => doc.target === 'draft').length
  return (
    <Card padding={4} radius={3} tone="positive" border>
      <Stack gap={3}>
        <Text weight="semibold">
          Imported {written.length} {written.length === 1 ? 'item' : 'items'}
          {drafts > 0 && ` · ${drafts} saved as ${drafts === 1 ? 'a draft' : 'drafts'} to review and publish`}
        </Text>
        {warnings.map((warning) => <Text key={warning} size={1} muted>! {warning}</Text>)}
        {written.map((doc) => (
          <Text key={doc.slug} size={1}>
            <IntentLink intent="edit" params={{ id: doc.document._id.replace(/^drafts\./, ''), type: doc.document._type }}>{doc.title}</IntentLink>
            {' '}· {doc.target === 'published' ? 'published' : 'draft'}
          </Text>
        ))}
      </Stack>
    </Card>
  )
}
