sqlmesh init duckdb
sqlmesh plan --auto-apply --no-prompts > /dev/null
sqlmesh fetchdf "select * from sqlmesh_example.full_model"
