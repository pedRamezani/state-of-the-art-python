"""Filter and chart temperatures.

Start it with: streamlit run app.py
"""

import polars as pl
import streamlit as st


@st.cache_data
def load_data() -> pl.DataFrame:
    """Load the data once, and not on every click."""
    return pl.DataFrame({
        "month": ["1 Jan", "2 Feb", "3 Mar", "4 Apr"] * 2,
        "city": ["Oslo"] * 4 + ["Lisbon"] * 4,
        "celsius": [-4, -3, 1, 6, 12, 13, 15, 16],
    })


st.title("Temperatures")
data = load_data()
cities = st.multiselect(
    "Cities", ["Oslo", "Lisbon"], default=["Oslo", "Lisbon"]
)
shown = data.filter(pl.col("city").is_in(cities))

warmest, coldest = st.columns(2)
warmest.metric("Warmest", f"{shown['celsius'].max()} °C")
coldest.metric("Coldest", f"{shown['celsius'].min()} °C")
st.line_chart(shown, x="month", y="celsius", color="city")
