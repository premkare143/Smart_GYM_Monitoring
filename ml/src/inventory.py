import os
import glob
import json
import pandas as pd

def scan_data():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    workspace_dir = os.path.dirname(base_dir)
    data_dir = os.path.join(base_dir, "data")
    
    files = []
    for root, dirs, filenames in os.walk(workspace_dir):
        # Exclude unwanted directories
        if any(skip in root for skip in ["node_modules", ".git", ".idea", ".dart_tool", "build", "dist"]):
            continue
        for f in filenames:
            ext = os.path.splitext(f)[1].lower()
            if ext in [".csv", ".json", ".xlsx", ".parquet"]:
                # Exclude package manifests
                if f in ["package.json", "package-lock.json", "manifest.json", "preview_manifest.json"]:
                    continue
                files.append(os.path.join(root, f))
                
    files = sorted(list(set(files)))
    
    out = []
    out.append("# Dataset Inventory (Smart Gym Management System)\n")
    out.append(f"Generated from full workspace scan. Total data files identified: {len(files)}\n\n")
    
    for fpath in files:
        rel_path = os.path.relpath(fpath, workspace_dir)
        size_bytes = os.path.getsize(fpath)
        size_kb = size_bytes / 1024.0
        ext = os.path.splitext(fpath)[1].lower()
        
        out.append(f"## `{rel_path}`\n")
        out.append(f"- **File Size**: {size_kb:.2f} KB ({size_bytes} bytes)")
        out.append(f"- **Format**: {ext.upper()}")
        
        try:
            df = None
            if ext == ".csv":
                df = pd.read_csv(fpath)
            elif ext == ".xlsx":
                # Read first sheet
                excel_file = pd.ExcelFile(fpath)
                sheet_names = excel_file.sheet_names
                out.append(f"- **Sheets**: {', '.join(sheet_names)}")
                df = pd.read_excel(fpath, sheet_name=sheet_names[0])
            elif ext == ".parquet":
                df = pd.read_parquet(fpath)
            elif ext == ".json":
                with open(fpath, "r", encoding="utf-8", errors="replace") as jf:
                    data = json.load(jf)
                if isinstance(data, list):
                    if len(data) > 0 and isinstance(data[0], dict):
                        df = pd.json_normalize(data)
                    else:
                        out.append(f"- **Structure**: List with {len(data)} items")
                elif isinstance(data, dict):
                    # Check for nested list or key-value dictionary
                    first_val = next(iter(data.values())) if data else None
                    if isinstance(first_val, list):
                        df = pd.json_normalize(first_val)
                    else:
                        out.append(f"- **Structure**: Dict with keys: {list(data.keys())[:10]}")
                        
            if df is not None:
                rows, cols = df.shape
                out.append(f"- **Row Count**: {rows}")
                out.append(f"- **Column Count**: {cols}")
                out.append(f"- **Duplicate Rows**: {df.duplicated().sum()}")
                
                # Columns with dtypes and null counts
                out.append("\n### Columns & Types:")
                out.append("| Column Name | Dtype | Null Count | % Missing |")
                out.append("|---|---|---|---|")
                for col in df.columns[:30]:  # limit to first 30 columns for readability
                    null_c = df[col].isnull().sum()
                    pct = (null_c / rows * 100) if rows > 0 else 0
                    out.append(f"| `{col}` | {df[col].dtype} | {null_c} | {pct:.1f}% |")
                if len(df.columns) > 30:
                    out.append(f"| ... and {len(df.columns) - 30} more columns | | | |")
                    
                # Sample row preview
                out.append("\n### Sample Row (Record 1):")
                if rows > 0:
                    sample = df.iloc[0].to_dict()
                    sample_str = json.dumps({k: str(v) for k, v in list(sample.items())[:12]}, indent=2)
                    out.append(f"```json\n{sample_str}\n```\n")
            else:
                out.append("- **Notes**: Non-tabular or complex structured data.\n")
        except Exception as err:
            out.append(f"- **Parse Warning**: Could not fully inspect tabular contents: {err}\n")
            
        out.append("\n---\n")
        
    out_path = os.path.join(base_dir, "DATA_INVENTORY.md")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(out))
        
    print(f"Inventory completed. Wrote {len(files)} files report to {out_path}")

if __name__ == "__main__":
    scan_data()

