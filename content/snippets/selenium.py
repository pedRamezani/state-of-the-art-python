"""Read a heading in a real browser."""

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as ec
from selenium.webdriver.support.wait import WebDriverWait

driver = webdriver.Chrome()
try:
    driver.get("https://www.python.org/")
    heading = WebDriverWait(driver, timeout=10).until(
        ec.visibility_of_element_located((By.TAG_NAME, "h2"))
    )
    print(heading.text)
finally:
    driver.quit()
