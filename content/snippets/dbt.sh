cat > dbt_project.yml <<'YAML'
name: weather
profile: weather
YAML
cat > profiles.yml <<'YAML'
weather:
  target: dev
  outputs:
    dev: {type: duckdb, path: weather.duckdb}
YAML
mkdir models
cat > models/readings.sql <<'SQL'
select * from (values ('Oslo', 4), ('Oslo', 8)) as t(city, celsius)
SQL
cat > models/averages.sql <<'SQL'
select city, avg(celsius) as average
from {{ ref('readings') }}
group by city
SQL
dbt --quiet run
dbt --quiet show --select averages
