pixi init weather
cd weather
pixi add python gdal
pixi add --pypi httpx
pixi run python -c "from osgeo import gdal; print(gdal.__version__)"
