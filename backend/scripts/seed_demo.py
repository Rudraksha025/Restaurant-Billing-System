"""Insert missing demo records in a single transaction. Only run manually."""

from decimal import Decimal

from sqlalchemy import select

from shared.db_service.database import SessionLocal
from src.models import Category, MenuItem, RestaurantSettings, RestaurantTable

MENU = {
    "Starters": [
        ("Paneer Tikka", 249),
        ("Veg Spring Rolls", 179),
        ("Hara Bhara Kebab", 199),
        ("Crispy Corn", 169),
    ],
    "Main Course": [
        ("Paneer Butter Masala", 299),
        ("Dal Makhani", 249),
        ("Veg Kolhapuri", 259),
        ("Kadai Paneer", 289),
    ],
    "Breads & Rice": [
        ("Butter Naan", 69),
        ("Garlic Naan", 89),
        ("Jeera Rice", 159),
        ("Veg Biryani", 249),
    ],
    "Beverages": [
        ("Masala Chai", 59),
        ("Cold Coffee", 129),
        ("Fresh Lime Soda", 89),
        ("Sweet Lassi", 109),
    ],
    "Desserts": [
        ("Gulab Jamun", 99),
        ("Rasmalai", 129),
        ("Chocolate Brownie", 179),
        ("Ice Cream Sundae", 149),
    ],
}


def seed(db):
    for name, items in MENU.items():
        cat = db.scalar(select(Category).where(Category.name == name))
        if cat is None:
            cat = Category(name=name)
            db.add(cat)
            db.flush()
        for title, price in items:
            query = select(MenuItem.id).where(
                MenuItem.category_id == cat.id, MenuItem.name == title
            )
            if db.scalar(query) is None:
                db.add(MenuItem(category_id=cat.id, name=title, price=Decimal(price)))
    for n in range(1, 11):
        label = f"T{n:02}"
        if (
            db.scalar(
                select(RestaurantTable.id).where(RestaurantTable.table_number == label)
            )
            is None
        ):
            db.add(RestaurantTable(table_number=label, capacity=4 if n <= 6 else 6))
    if db.get(RestaurantSettings, 1) is None:
        db.add(
            RestaurantSettings(
                id=1,
                restaurant_name="Spice Garden Restaurant",
                address="Demo Restaurant, India",
                phone="0000000000",
            )
        )


if __name__ == "__main__":
    with SessionLocal.begin() as db:
        seed(db)
    print("Demo menu, tables and settings ready.")
