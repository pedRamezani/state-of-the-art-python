"""Measure distances between cities on a map projection."""

import geopandas as gpd

cities = gpd.GeoDataFrame(
    {"city": ["Oslo", "Bergen"]},
    geometry=gpd.points_from_xy([10.75, 5.32], [59.91, 60.39]),
    crs="EPSG:4326",
)

metres = cities.to_crs("EPSG:32632")
distance = metres.geometry[0].distance(metres.geometry[1])
print(f"Oslo to Bergen: {distance / 1000:.0f} km")
