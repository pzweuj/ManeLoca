# ManeLoca

ManeLoca (MANE Locus) is a web tool that helps locate genomic coordinates within MANE Select transcripts.

## Use

Use [ManeLoca Online](https://maneloca.biotools.space/) 

## Overview

ManeLoca is a React-based web application that allows users to easily find the corresponding position in MANE Select transcripts given a genomic coordinate. MANE (Matched Annotation from NCBI and EMBL-EBI) Select transcripts represent a high-confidence set of human transcript annotations agreed upon by both NCBI and Ensembl.

## Features

- Simple and intuitive user interface
- Convert genomic coordinates to MANE transcript positions
- Support for GRCh38/GRCh37 genome assembly
- Detailed transcript information display

## Install

```bash
git clone https://github.com/pzweuj/ManeLoca.git
cd ManeLoca

# database update (option)
git clone https://github.com/pzweuj/ManeSelectBed.git
python merge_data.py --source-dir ManeSelectBed

# Run
npm install
npm run dev
```

Coordinate searches use one-based genomic positions. Shared hits appear as a single expandable row. Column filters and TSV export use the underlying annotations.

To rebuild data from a sibling checkout, run `python merge_data.py --source-dir ../ManeSelectBed`. The source checkout must include the overlap exon files.

## Shot
![preview](preview_shot.png)

## Link
[ManeSelectBed](https://github.com/pzweuj/ManeSelectBed)



