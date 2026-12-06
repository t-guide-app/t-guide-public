# T-Guide

Route-based guided audio platform.

## Traveler website

`_website/en.json` is the website’s English master copy. The layout and shared assets flow to each language from the same source. Localized wording is kept in its own file, and the website generator verifies that each edition was reviewed against the current English copy.

Run `node _website/build.mjs` to regenerate the four static pages and `node _website/build.mjs --check` to verify the generated files. When the English revision changes, the generator identifies any edition whose copy still needs review. Update that edition’s `reviewedEnglishRevision` after reviewing its translation. Changing localized wording only changes that edition’s output.

The language selector uses unmodified [Twemoji flag graphics](https://github.com/jdecked/twemoji/tree/v16.0.1) by Twitter and the Twemoji contributors under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Public Technical Documentation

### Core Documents

- [Stitcher Method v1](stitcher-method-v1.md)
- [Parallel GPX Trigger Handling v1](parallel-gpx-trigger-v1.md)

## Overview

T-Guide is a route-based guided audio system.

The platform compiles narrated driving routes offline and produces route-constrained GPS trigger zones and runtime manifests.

The system separates:

- Compile-time route processing
- Runtime GPS trigger detection
- Conditional audio selection

## Prior Art Disclosure

The documents in this repository are published as public technical disclosures describing the architecture and operation of the system.

### Documents

- Stitcher Method v1
- Parallel GPX Trigger Handling v1
