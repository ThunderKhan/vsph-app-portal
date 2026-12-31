---
name: VSPH App Portal
colors:
  primary: '#00255a'
  interactive: '#0069c8'
  accent: '#50c0e8'
  canvas: '#ffffff'
  surface: '#f7f8fa'
  ink: '#182230'
  secondary-ink: '#435c7d'
  line: '#e4e7ec'
  selected: '#edf4fb'
  error: '#9b2942'
---

# VSPH App Portal

This describes the **implemented portal**, not the Leads product referenced in the legacy
brand guide. The launcher helps people reach their own apps; the administration pages
help a superadmin maintain records. Neither is a marketing landing page.

## Palette and type

Light surfaces use cool gray for separation, navy for primary actions and core blue for
interactive accents. Reserve pale blue for selected navigation and banner surfaces.
Error text accompanies error colors. The dark theme changes semantic roles, not just
the background: canvas and sidebar become deep slate, ink becomes pale, and borders
stay distinct. Keep the System, Light and Dark choices. Print does not inherit dark mode.

Use local Inter with Arial/sans-serif fallback. The welcome title is 23–30px at 700
weight with compact leading, dashboard section headings 18–23px at 650, and sidebar
group labels 12px at 600. Long record names must remain readable without expanding the
viewport. Use the real name or short description, not internal keys as decorative copy.

## Interaction and components

- **Navigation:** The sidebar is the header. The compact rail keeps the General icons on
  one vertical axis. On expand, reveal labels, permitted apps, and the account name
  beside its avatar; do not introduce a second top strip. The resting rail toggle uses
  the favicon mark. Preserve keyboard focus, visible focus outlines and shortcut hints.
- **Launcher:** The banner puts text at left and supplied artwork at right. Use the local
  CRM and LMS marks in app cards rather than stamping the V mark on every app.
  Cards use an 8px radius, restrained shadow and a lighter accent on interaction.
  Keep the hover effect optional and disable movement with reduced motion.
- **Management:** Keep record lists scannable. Give the row one Edit action and put its
  management controls on the detail page. Primary buttons are filled; destructive
  controls use a border, explicit text and confirmation where applicable. Keep inline
  form labels, field errors, keyboard navigation, and a true empty state.
- **Identity:** Use the existing local avatar and organization-mark components. Do not
  substitute monograms, select external image URLs, or invent records in an empty list.

## Layout

The sign-in page has a two-column desktop layout with original doorway artwork, separate
from the authenticated shell. The shell gives the sidebar 248–280px when expanded.
Desktop content gutters are 24–32px and sections are spaced 28–36px apart. App cards
go from five columns to three at 1250px, two at 980px and one at 540px. At 760px
or narrower, use a 16px content gutter; expanded navigation overlays the content.
Coarse pointers get larger actions and no desktop shortcut keycaps.

## Applying this reference

For a new management screen, describe the record, its action and its true empty state
before choosing artwork. For a new launcher card, reuse the app mark, title and short
description. Test each in light/dark, narrow/desktop, and with keyboard input.

Source of truth: [base styles](../frontend/src/styles.css),
[dashboard](../frontend/src/dashboard.css), [administration](../frontend/src/admin.css),
[themes](../frontend/src/theme.css) and [checked-in artwork](../frontend/public/branding/).
