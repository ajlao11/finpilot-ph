# PUNDO

Grow at your own pace

Use the uppercase text wordmark until the owner supplies the official logo. Use the full tagline when space permits. Keep existing application identifiers, storage keys and API names stable.

## Color and theme

Define semantic roles in [tokens.ts](src/ui/tokens.ts). Read them with `useTheme()` from [theme.tsx](src/ui/theme.tsx). Authentication follows system appearance. The signed-in workspace uses the saved system, light or dark preference.

| Role | Light | Dark |
| --- | --- | --- |
| Page background | #F5F9FC | Midnight Navy #0B1320 |
| Cards, forms, tables, modals and navigation | White #FFFFFF | #142334 |
| Primary text | Midnight Navy #0B1320 | Ice Mint #E6FFFA |
| Muted text | #435B68 | #B4CBD4 |
| Solid primary button | Deep Teal #0B7285 | Turquoise #2EC4B6 |
| Button text | #FFFFFF | #0B1320 |
| Accent | Turquoise #2EC4B6 | Deep Teal #0B7285 |
| Highlight | Mint Green #A7F3D0 | Mint Green #A7F3D0 |
| Selected navigation | Ice Mint #E6FFFA | #193B49 |
| Divider | #DBE4EB | #2E465B |
| Input outline | #67828B | #7896AA |
| Focus | #07596B | #A7F3D0 |

In light mode reserve Ice Mint for selected items and subtle tints. Use the chart and event palettes for data. Pair color with labels, amounts or event descriptions. Use positive, warn and danger tokens with explicit status text. Keep normal text contrast at least 4.5 to 1.

## Typography and spacing

Use bundled Inter with system fallback. Set body copy in regular 400, labels in semibold 600, headings in bold 700 and the wordmark in extra bold 800. Use 12–13 px captions and labels, 14 px body, 15 px controls, 16 px inputs and section headings, 22 px values and 23 px page titles. Allow text to wrap and scale.

Use 4, 8, 12, 16, 20 and 28 px spacing tokens. Use 8 px control corners and 12 px panel corners. Separate panels with thin borders and whitespace. Keep surfaces flat and avoid decorative effects.

## Components

- Use [shared controls](src/ui/components.tsx) for buttons, fields, choices and loading states. Keep field labels visible above outlined inputs. Give icon-only actions accessible names. Use Feather icons.
- Use solid buttons for primary actions. Apply the matching hover, pressed, focus and disabled tokens. Keep selected and disabled states available to assistive technology.
- Group related amounts in compact tables with explicit column headings. Align numeric values consistently. Use stacked rows where narrow screens need more space.
- Show the sidebar from 900 px. Below that width, use compact navigation and the text wordmark.
- From 1000 px, place the calendar and cash scenario on the left and the selected date, payments, activities and editor on the right. On narrower screens, show the month above the agenda. Keep event categories readable in the agenda.
- Check light and dark modes, keyboard focus, narrow layouts and saved preferences after changing shared components. Run `npm test`, `npm run typecheck` and `npm run build:web`. The isolated Edge smoke test uses the exported web build.
