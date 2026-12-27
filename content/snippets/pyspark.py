"""Average the temperature per city on a cluster."""

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("weather").getOrCreate()

readings = spark.read.parquet("s3a://weather/readings/")
averages = readings.groupBy("city").agg(
    F.avg("celsius").alias("average")
)
averages.write.mode("overwrite").parquet(
    "s3a://weather/averages/"
)
