import os
import pandas as pd

# 获取当前脚本的绝对路径
script_dir = os.path.dirname(os.path.abspath(__file__))


def merge_bed(exon_bed: str, intron_bed: str, output_bed: str) -> None:
    """合并 exon 和 intron BED 文件，添加 location 前缀后排序输出。

    Args:
        exon_bed: exon BED 文件路径
        intron_bed: intron BED 文件路径
        output_bed: 输出 BED 文件路径
    """
    if not os.path.exists(exon_bed):
        raise FileNotFoundError(f"Exon BED file not found: {exon_bed}")
    if not os.path.exists(intron_bed):
        raise FileNotFoundError(f"Intron BED file not found: {intron_bed}")

    df_exon = pd.read_csv(exon_bed, sep="\t")
    df_intron = pd.read_csv(intron_bed, sep="\t")

    df_exon["location"] = "exon" + df_exon["location"].astype(str)
    df_intron["location"] = "intron" + df_intron["location"].astype(str)

    # 合并并排序
    df_merged = pd.concat([df_exon, df_intron])
    df_sort = df_merged.sort_values(by=["#chrom", "start"], ascending=[True, True])
    df_sort.to_csv(output_bed, sep="\t", index=False, header=None)
    print(f"Merged {len(df_sort)} rows -> {output_bed}")


if __name__ == "__main__":
    output_dir = os.path.join(script_dir, "public", "data")
    os.makedirs(output_dir, exist_ok=True)

    merge_bed(
        os.path.join(script_dir, "ManeSelectBed", "GRCh37", "Gencode.GRCh37.exon.cor.bed"),
        os.path.join(script_dir, "ManeSelectBed", "GRCh37", "Gencode.GRCh37.intron.bed"),
        os.path.join(output_dir, "GRCh37.bed"),
    )
    merge_bed(
        os.path.join(script_dir, "ManeSelectBed", "GRCh38", "Gencode.GRCh38.exon.cor.bed"),
        os.path.join(script_dir, "ManeSelectBed", "GRCh38", "Gencode.GRCh38.intron.bed"),
        os.path.join(output_dir, "GRCh38.bed"),
    )
