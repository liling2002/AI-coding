import zipfile
import os
import sys

def create_epub(source_dir, output_file):
    with zipfile.ZipFile(output_file, 'w', compression=zipfile.ZIP_DEFLATED) as epub:
        # 1. Add mimetype file first, UNCOMPRESSED
        mimetype_path = os.path.join(source_dir, 'mimetype')
        epub.write(mimetype_path, 'mimetype', compress_type=zipfile.ZIP_STORED)
        
        # 2. Add all other files
        for root, dirs, files in os.walk(source_dir):
            for file in files:
                if file == 'mimetype':
                    continue
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, source_dir)
                epub.write(file_path, arcname)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python zip_epub.py <source_dir> <output_file>")
        sys.exit(1)
    create_epub(sys.argv[1], sys.argv[2])
