"""
Protonic Nutrition Product Scraper
Scrapes all products from https://protonicnutrition.pk/
Extracts: name, price, description, images, category
"""

import requests
from bs4 import BeautifulSoup
import json
import os
import time
import logging
import re
from datetime import datetime
from urllib.parse import urljoin

# Configuration
BASE_URL = "https://protonicnutrition.pk"
DELAY_BETWEEN_REQUESTS = 1.5  # seconds
MAX_RETRIES = 3

# Categories to scrape
CATEGORIES = {
    "protein_powder": "/collections/protein-powder-price-in-pakistan/",
    "weight_gainers": "/collections/mass-gainer-in-pakistan/",
    "weight_loss": "/collections/weight-loss/",
    "vitamins_minerals": "/collections/multivitamins-in-pakistan/",
    "amino_acids": "/collections/amino-acids-in-pakistan/",
    "performance": "/collections/performance/",
    "protein_bars": "/collections/protein-meal-bars-in-pakistan/",
    "gym_accessories": "/collections/gym-accessories/",
    "protonic_supplements": "/collections/protonic-suplements/",
}

# Setup directories
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "data")
CATEGORIES_DIR = os.path.join(DATA_DIR, "categories")
LOGS_DIR = os.path.join(SCRIPT_DIR, "logs")

for directory in [DATA_DIR, CATEGORIES_DIR, LOGS_DIR]:
    os.makedirs(directory, exist_ok=True)

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(os.path.join(LOGS_DIR, 'scraper.log')),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Session with headers
session = requests.Session()
session.headers.update({
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
})


def fetch_page(url: str, retries: int = MAX_RETRIES) -> BeautifulSoup | None:
    """Fetch a page and return BeautifulSoup object."""
    for attempt in range(retries):
        try:
            response = session.get(url, timeout=30)
            response.raise_for_status()
            time.sleep(DELAY_BETWEEN_REQUESTS)
            return BeautifulSoup(response.text, 'lxml')
        except requests.RequestException as e:
            logger.warning(f"Attempt {attempt + 1}/{retries} failed for {url}: {e}")
            if attempt < retries - 1:
                time.sleep(3)
    logger.error(f"Failed to fetch {url} after {retries} attempts")
    return None


def get_product_links_from_page(soup: BeautifulSoup) -> list[str]:
    """Extract all product links from a category/shop page."""
    links = []
    # Try multiple selectors for product links
    product_containers = soup.select('.product-grid-item, .wd-product, .product')
    
    for container in product_containers:
        # Find product link
        link_elem = container.select_one('a.product-image-link, .wd-entities-title a, a[href*="/products/"]')
        if link_elem and link_elem.get('href'):
            href = link_elem['href']
            if '/products/' in href:
                full_url = urljoin(BASE_URL, href)
                if full_url not in links:
                    links.append(full_url)
    
    return links


def get_next_page_url(soup: BeautifulSoup, current_url: str) -> str | None:
    """Get the URL of the next page if it exists."""
    # Look for next page link
    next_link = soup.select_one('.next.page-numbers, a.next, .woocommerce-pagination a.next')
    if next_link and next_link.get('href'):
        return urljoin(BASE_URL, next_link['href'])
    return None


def scrape_all_product_links(category_url: str) -> list[str]:
    """Scrape all product links from a category, handling pagination."""
    all_links = []
    current_url = category_url
    page_num = 1
    
    while current_url:
        logger.info(f"  Fetching page {page_num}: {current_url}")
        soup = fetch_page(current_url)
        
        if not soup:
            break
        
        links = get_product_links_from_page(soup)
        all_links.extend(links)
        logger.info(f"  Found {len(links)} products on page {page_num}")
        
        current_url = get_next_page_url(soup, current_url)
        page_num += 1
    
    return list(set(all_links))  # Remove duplicates


def clean_price(price_text: str) -> dict:
    """Extract price values from price text."""
    price_text = price_text.strip()
    
    # Extract numbers with currency
    prices = re.findall(r'[\d,]+(?:\.\d{2})?', price_text.replace(',', ''))
    
    result = {
        "raw": price_text,
        "currency": "PKR"
    }
    
    if len(prices) >= 2:
        result["original_price"] = float(prices[0])
        result["current_price"] = float(prices[1])
    elif len(prices) == 1:
        result["current_price"] = float(prices[0])
        result["original_price"] = None
    else:
        result["current_price"] = None
        result["original_price"] = None
    
    return result


def scrape_product_details(url: str) -> dict | None:
    """Scrape detailed information from a product page."""
    soup = fetch_page(url)
    if not soup:
        return None
    
    product = {
        "url": url,
        "scraped_at": datetime.now().isoformat()
    }
    
    # Product name
    title_elem = soup.select_one('h1.product_title, .product-title h1, h1')
    product["name"] = title_elem.get_text(strip=True) if title_elem else "Unknown"
    
    # Price
    price_elem = soup.select_one('.summary .price, .product-summary .price, .price')
    if price_elem:
        product["price"] = clean_price(price_elem.get_text())
    else:
        product["price"] = {"raw": "N/A", "current_price": None}
    
    # Description
    desc_elem = soup.select_one('.woocommerce-Tabs-panel--description, .wd-tab-content, .product-description, #tab-description')
    if desc_elem:
        # Get text and clean it
        description = desc_elem.get_text(separator='\n', strip=True)
        product["description"] = description
    else:
        # Try short description
        short_desc = soup.select_one('.woocommerce-product-details__short-description, .product-short-description')
        product["description"] = short_desc.get_text(strip=True) if short_desc else ""
    
    # Images
    images = []
    gallery = soup.select('.woocommerce-product-gallery img, .product-gallery img, .product-images img')
    for img in gallery:
        src = img.get('data-large_image') or img.get('data-src') or img.get('src')
        if src and src not in images and 'placeholder' not in src.lower():
            images.append(urljoin(BASE_URL, src))
    product["images"] = images[:5]  # Limit to 5 images
    
    # SKU
    sku_elem = soup.select_one('.sku, .product_meta .sku')
    product["sku"] = sku_elem.get_text(strip=True) if sku_elem else None
    
    # Categories on page
    cat_elems = soup.select('.posted_in a, .product_meta .posted_in a')
    product["categories_on_page"] = [c.get_text(strip=True) for c in cat_elems]
    
    # Stock status
    stock_elem = soup.select_one('.stock, .availability')
    if stock_elem:
        stock_text = stock_elem.get_text(strip=True).lower()
        product["in_stock"] = 'out of stock' not in stock_text
    else:
        product["in_stock"] = True
    
    return product


def scrape_category(category_name: str, category_path: str) -> list[dict]:
    """Scrape all products from a category."""
    logger.info(f"\n{'='*50}")
    logger.info(f"Scraping category: {category_name}")
    logger.info(f"{'='*50}")
    
    category_url = urljoin(BASE_URL, category_path)
    product_links = scrape_all_product_links(category_url)
    
    logger.info(f"Found {len(product_links)} unique products in {category_name}")
    
    products = []
    for i, link in enumerate(product_links, 1):
        logger.info(f"  [{i}/{len(product_links)}] Scraping: {link}")
        product = scrape_product_details(link)
        if product:
            product["category"] = category_name
            products.append(product)
    
    return products


def save_to_json(data: list | dict, filepath: str):
    """Save data to JSON file."""
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    logger.info(f"Saved data to {filepath}")


def main():
    """Main scraping function."""
    logger.info("="*60)
    logger.info("PROTONIC NUTRITION SCRAPER")
    logger.info(f"Started at: {datetime.now().isoformat()}")
    logger.info("="*60)
    
    all_products = []
    category_stats = {}
    
    for category_name, category_path in CATEGORIES.items():
        try:
            products = scrape_category(category_name, category_path)
            
            # Save category file
            category_file = os.path.join(CATEGORIES_DIR, f"{category_name}.json")
            save_to_json(products, category_file)
            
            all_products.extend(products)
            category_stats[category_name] = len(products)
            
        except Exception as e:
            logger.error(f"Error scraping {category_name}: {e}")
            category_stats[category_name] = 0
    
    # Remove duplicates based on URL
    seen_urls = set()
    unique_products = []
    for product in all_products:
        if product["url"] not in seen_urls:
            seen_urls.add(product["url"])
            unique_products.append(product)
    
    # Save combined file
    combined_file = os.path.join(DATA_DIR, "products.json")
    save_to_json({
        "scraped_at": datetime.now().isoformat(),
        "total_products": len(unique_products),
        "category_counts": category_stats,
        "products": unique_products
    }, combined_file)
    
    # Print summary
    logger.info("\n" + "="*60)
    logger.info("SCRAPING COMPLETE")
    logger.info("="*60)
    logger.info(f"Total unique products: {len(unique_products)}")
    logger.info("\nProducts per category:")
    for cat, count in category_stats.items():
        logger.info(f"  - {cat}: {count}")
    logger.info(f"\nData saved to: {DATA_DIR}")
    logger.info("="*60)


if __name__ == "__main__":
    main()
