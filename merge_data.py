import argparse
import csv
from collections import defaultdict
from pathlib import Path
from tempfile import NamedTemporaryFile


PROJECT = Path(__file__).resolve().parent


def merge_bed(exon_bed: Path, intron_bed: Path, output_bed: Path) -> None:
    by_chromosome = defaultdict(list)
    with exon_bed.open(encoding="utf-8", newline="") as source:
        for chrom, start, end, name, _, strand in csv.reader(source, delimiter="\t"):
            symbol, refseq, ensembl, number = name.split("|")
            by_chromosome[chrom].append(
                (chrom, int(start) + 1, int(end), f"exon{number}", symbol, refseq, ensembl, strand)
            )

    with intron_bed.open(encoding="utf-8", newline="") as source:
        rows = csv.reader(source, delimiter="\t")
        next(rows)
        for chrom, start, end, number, symbol, refseq, ensembl, strand in rows:
            by_chromosome[chrom].append(
                (chrom, int(start), int(end), f"intron{number}", symbol, refseq, ensembl, strand)
            )

    target = NamedTemporaryFile(
        mode="w", encoding="utf-8", newline="", dir=output_bed.parent, delete=False
    )
    temporary_path = Path(target.name)
    try:
        with target:
            writer = csv.writer(target, delimiter="\t", lineterminator="\n")
            for chrom in sorted(by_chromosome):
                writer.writerows(sorted(by_chromosome[chrom], key=lambda row: row[1]))
        temporary_path.replace(output_bed)
    finally:
        temporary_path.unlink(missing_ok=True)
    print(f"Merged {sum(map(len, by_chromosome.values()))} rows -> {output_bed}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build ManeLoca annotation tables.")
    parser.add_argument("--source-dir", type=Path, default=PROJECT / "ManeSelectBed")
    args = parser.parse_args()

    output = PROJECT / "public" / "data"
    output.mkdir(parents=True, exist_ok=True)
    for assembly in ("GRCh37", "GRCh38"):
        source = args.source_dir / assembly
        merge_bed(
            source / f"Gencode.{assembly}.exon.overlap.bed",
            source / f"Gencode.{assembly}.intron.bed",
            output / f"{assembly}.bed",
        )


if __name__ == "__main__":
    main()
