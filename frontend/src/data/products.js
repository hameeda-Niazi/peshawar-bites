const photo = (imageId) =>
  `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=960&q=82`;

const menuSections = [
  {
    category: 'Pizza',
    images: [
      'photo-1574071318508-1cdbab80d002',
      'photo-1565299624946-b28f40a0ae38',
      'photo-1513104890138-7c749659a591',
      'photo-1593560708920-61dd98c46a4e',
    ],
    items: [
      {
        name: 'Crown Crust Pizza',
        description: 'A golden crown crust filled with creamy cheese and seasoned chicken.',
        sizes: [
          { name: 'Small', price: 1090 },
          { name: 'Regular', price: 1690 },
          { name: 'Large', price: 2390 },
          { name: 'Party', price: 3290 },
        ],
        badge: 'Best seller',
        featured: true,
        popularity: 98,
        ingredients: ['Chicken', 'Mozzarella', 'Crown crust'],
      },
      {
        name: 'Stuff Crust Pizza',
        description: 'Classic hand-tossed pizza with a rich mozzarella-stuffed edge.',
        sizes: [
          { name: 'Small', price: 990 },
          { name: 'Regular', price: 1590 },
          { name: 'Large', price: 2290 },
          { name: 'Party', price: 3190 },
        ],
        ingredients: ['Mozzarella', 'House sauce', 'Herbs'],
      },
      {
        name: 'Chicken Tikka Pizza',
        description: 'Smoky tikka chicken, peppers and melted cheese on our house sauce.',
        sizes: [
          { name: 'Small', price: 990 },
          { name: 'Regular', price: 1590 },
          { name: 'Large', price: 2290 },
          { name: 'Party', price: 3190 },
        ],
        badge: 'Popular',
        popularity: 91,
        ingredients: ['Tikka chicken', 'Green pepper', 'Mozzarella'],
      },
      {
        name: 'Fajita Pizza',
        description: 'Tender fajita chicken with peppers, onions and a lively spice blend.',
        sizes: [
          { name: 'Small', price: 990 },
          { name: 'Regular', price: 1590 },
          { name: 'Large', price: 2290 },
          { name: 'Party', price: 3190 },
        ],
        spicyLevel: 2,
        ingredients: ['Fajita chicken', 'Onion', 'Green pepper'],
      },
      {
        name: 'Malai Boti Pizza',
        description: 'Creamy malai boti, herbs and cheese for a mellow, smoky bite.',
        sizes: [
          { name: 'Small', price: 1090 },
          { name: 'Regular', price: 1690 },
          { name: 'Large', price: 2390 },
          { name: 'Party', price: 3290 },
        ],
        ingredients: ['Malai boti', 'Creamy sauce', 'Mozzarella'],
      },
      {
        name: 'Pepperoni Pizza',
        description: 'A generous layer of savoury pepperoni and bubbling mozzarella.',
        sizes: [
          { name: 'Small', price: 1190 },
          { name: 'Regular', price: 1790 },
          { name: 'Large', price: 2490 },
          { name: 'Party', price: 3390 },
        ],
        ingredients: ['Pepperoni', 'Mozzarella', 'Tomato sauce'],
      },
      {
        name: 'Cheese Lover Pizza',
        description: 'A comforting blend of cheeses with a golden, stretchy finish.',
        sizes: [
          { name: 'Small', price: 1090 },
          { name: 'Regular', price: 1690 },
          { name: 'Large', price: 2390 },
          { name: 'Party', price: 3290 },
        ],
        ingredients: ['Mozzarella', 'Cheddar', 'House cheese blend'],
      },
      {
        name: 'Special Peshawar Pizza',
        description: 'A house favourite loaded with spiced chicken, olives and cheese.',
        sizes: [
          { name: 'Small', price: 1190 },
          { name: 'Regular', price: 1790 },
          { name: 'Large', price: 2490 },
          { name: 'Party', price: 3390 },
        ],
        badge: 'House special',
        featured: true,
        popularity: 96,
        spicyLevel: 2,
        ingredients: ['Spiced chicken', 'Olives', 'Mozzarella'],
      },
      {
        name: 'Supreme Pizza',
        description: 'A loaded combination of chicken, vegetables and bold house seasoning.',
        sizes: [
          { name: 'Small', price: 1190 },
          { name: 'Regular', price: 1790 },
          { name: 'Large', price: 2490 },
          { name: 'Party', price: 3390 },
        ],
        ingredients: ['Chicken', 'Mushrooms', 'Peppers', 'Olives'],
      },
    ],
  },
  {
    category: 'Burgers',
    images: [
      'photo-1568901346375-23c9450c58cd',
      'photo-1550547660-d9450f859349',
      'photo-1561758033-d89a9ad46330',
    ],
    items: [
      {
        name: 'Zinger Burger',
        description: 'Crunchy, seasoned chicken with crisp lettuce and creamy house sauce.',
        price: 590,
        badge: 'Best seller',
        featured: true,
        popularity: 97,
        ingredients: ['Crispy chicken', 'Lettuce', 'House sauce'],
      },
      {
        name: 'Bazinga Burger',
        description: 'A bold double-crunch chicken burger with cheese and a spicy kick.',
        price: 790,
        badge: 'Popular',
        popularity: 93,
        spicyLevel: 2,
        ingredients: ['Crispy chicken', 'Cheddar', 'Spicy sauce'],
      },
      {
        name: 'Beef Burger',
        description: 'Juicy grilled beef patty, fresh lettuce and tangy burger sauce.',
        price: 690,
        ingredients: ['Beef patty', 'Lettuce', 'Burger sauce'],
      },
      {
        name: 'Cheese Burger',
        description: 'A classic beef patty finished with melted cheese and pickles.',
        price: 750,
        ingredients: ['Beef patty', 'Cheddar', 'Pickles'],
      },
      {
        name: 'Crispy Chicken Burger',
        description: 'Golden crispy chicken, crunchy slaw and a soft toasted bun.',
        price: 650,
        ingredients: ['Crispy chicken', 'Slaw', 'Pepper mayo'],
      },
      {
        name: 'Double Patty Burger',
        description: 'Two juicy patties, melted cheese and all the classic fixings.',
        price: 990,
        badge: 'Big bite',
        ingredients: ['Two beef patties', 'Cheddar', 'House sauce'],
      },
      {
        name: 'Special House Burger',
        description: 'Our signature stack with a choice cut, cheese and special sauce.',
        price: 890,
        badge: 'House special',
        featured: true,
        popularity: 90,
        ingredients: ['Grilled patty', 'Cheese', 'Special sauce'],
      },
    ],
  },
  {
    category: 'Sandwiches',
    images: [
      'photo-1553909489-cd47e0ef937f',
      'photo-1528735602780-2552fd46c7af',
      'photo-1521390188846-e2a3a97453a0',
    ],
    items: [
      {
        name: 'Club Sandwich',
        description: 'Triple-decker chicken, egg and crisp salad with golden fries.',
        price: 850,
        badge: 'Popular',
        ingredients: ['Chicken', 'Egg', 'Lettuce', 'Tomato'],
      },
      {
        name: 'Euro Sandwich',
        description: 'Grilled chicken, cheese and fresh vegetables in toasted bread.',
        price: 790,
        ingredients: ['Grilled chicken', 'Cheese', 'Fresh vegetables'],
      },
      {
        name: 'Mexican Sandwich',
        description: 'Spicy chicken, peppers and a smoky chipotle-style house dressing.',
        price: 790,
        spicyLevel: 2,
        ingredients: ['Spiced chicken', 'Peppers', 'Smoky dressing'],
      },
      {
        name: 'Chicken Sandwich',
        description: 'Tender chicken and crisp greens in a soft, freshly toasted sandwich.',
        price: 650,
        ingredients: ['Chicken', 'Lettuce', 'Mayo'],
      },
      {
        name: 'Pizza Stacker',
        description: 'A layered, cheesy chicken stack inspired by our favourite pizza.',
        price: 890,
        badge: 'House special',
        ingredients: ['Chicken', 'Mozzarella', 'Pizza sauce'],
      },
    ],
  },
  {
    category: 'Pasta',
    images: [
      'photo-1473093295043-cdd812d0e601',
      'photo-1551183053-bf91a1d81141',
      'photo-1473093295043-cdd812d0e601',
    ],
    items: [
      {
        name: 'Alfredo Pasta',
        description: 'Penne tossed in a smooth cream sauce with parmesan and herbs.',
        price: 990,
        ingredients: ['Penne', 'Cream', 'Parmesan'],
      },
      {
        name: 'Creamy Chicken Pasta',
        description: 'Tender chicken and penne folded through our rich creamy sauce.',
        price: 1090,
        badge: 'Popular',
        ingredients: ['Chicken', 'Penne', 'Cream sauce'],
      },
      {
        name: 'Crunchy Chicken Pasta',
        description: 'Creamy pasta paired with crispy chicken for a satisfying contrast.',
        price: 1190,
        ingredients: ['Crispy chicken', 'Penne', 'Cream sauce'],
      },
      {
        name: 'Spicy Chicken Pasta',
        description: 'Chicken, peppers and pasta with a lively chilli-tomato sauce.',
        price: 1090,
        spicyLevel: 2,
        ingredients: ['Chicken', 'Penne', 'Chilli tomato sauce'],
      },
      {
        name: 'Special Cheese Pasta',
        description: 'A generous cheese blend melted through a creamy pasta favourite.',
        price: 1190,
        badge: 'House special',
        ingredients: ['Penne', 'Mozzarella', 'Cheddar'],
      },
    ],
  },
  {
    category: 'Platters',
    images: [
      'photo-1544025162-d76694265947',
      'photo-1529042410759-befb1204b468',
      'photo-1544025162-d76694265947',
    ],
    items: [
      {
        name: 'Chicken Platter',
        description: 'A generous serving of grilled chicken, fries and fresh salad.',
        price: 1490,
        badge: 'Popular',
        ingredients: ['Grilled chicken', 'Fries', 'Fresh salad'],
      },
      {
        name: 'BBQ Platter',
        description: 'Smoky chicken tikka and seekh kebab with naan and chutney.',
        price: 1890,
        featured: true,
        popularity: 92,
        ingredients: ['Chicken tikka', 'Seekh kebab', 'Naan', 'Chutney'],
      },
      {
        name: 'Family Platter',
        description: 'A sharing-size mix of grilled favourites, sides and warm bread.',
        price: 3490,
        badge: 'For sharing',
        ingredients: ['BBQ chicken', 'Kebabs', 'Fries', 'Naan'],
      },
      {
        name: 'Special House Platter',
        description: 'Our signature mix of chicken, kebabs, fries and house sauces.',
        price: 2790,
        badge: 'House special',
        ingredients: ['Grilled chicken', 'Kebabs', 'Fries', 'House sauces'],
      },
    ],
  },
  {
    category: 'Starters',
    images: [
      'photo-1527477396000-e27163b481c2',
      'photo-1562967914-608f82629710',
      'photo-1573080496219-bb080dd4f877',
    ],
    items: [
      {
        name: 'Chicken Wings',
        description: 'Juicy wings tossed in your choice of tangy or spicy house glaze.',
        price: 790,
        badge: 'Popular',
        ingredients: ['Chicken wings', 'House glaze'],
      },
      {
        name: 'Chicken Nuggets',
        description: 'Golden, bite-size chicken nuggets served with a dipping sauce.',
        price: 490,
        ingredients: ['Chicken', 'Golden crumb', 'Dip'],
      },
      {
        name: 'Chicken Strips',
        description: 'Crispy chicken strips served hot with our signature dip.',
        price: 650,
        ingredients: ['Chicken', 'Crispy coating', 'Signature dip'],
      },
      {
        name: 'Loaded Fries',
        description: 'Crisp fries topped with cheese, chicken and house sauce.',
        price: 690,
        badge: 'Best seller',
        ingredients: ['Fries', 'Chicken', 'Cheese', 'House sauce'],
      },
      {
        name: 'French Fries',
        description: 'Hot, golden fries with a light seasoning and a side of ketchup.',
        price: 350,
        ingredients: ['Potatoes', 'House seasoning'],
      },
      {
        name: 'Garlic Bread',
        description: 'Toasted bread with fragrant garlic butter and herbs.',
        price: 390,
        ingredients: ['Bread', 'Garlic butter', 'Herbs'],
      },
    ],
  },
  {
    category: 'Deals',
    images: [
      'photo-1565299624946-b28f40a0ae38',
      'photo-1550547660-d9450f859349',
      'photo-1544025162-d76694265947',
    ],
    items: [
      {
        name: 'Pizza Deals',
        description: 'A regular favourite pizza with fries and a chilled drink.',
        price: 1790,
        oldPrice: 2090,
        badge: 'Save PKR 300',
        featured: true,
        popularity: 95,
        ingredients: ['Regular pizza', 'Fries', 'Soft drink'],
      },
      {
        name: 'Burger Deals',
        description: 'A crispy chicken burger, regular fries and a refreshing drink.',
        price: 990,
        oldPrice: 1190,
        badge: 'Save PKR 200',
        featured: true,
        popularity: 94,
        ingredients: ['Zinger burger', 'Fries', 'Soft drink'],
      },
      {
        name: 'Family Deals',
        description: 'A party-size pizza, two burgers, sides and drinks for sharing.',
        price: 4490,
        oldPrice: 4990,
        badge: 'Family favourite',
        ingredients: ['Party pizza', 'Two burgers', 'Sides', 'Drinks'],
      },
      {
        name: 'Friends Deals',
        description: 'Two regular pizzas and a large side for a table of friends.',
        price: 3290,
        oldPrice: 3690,
        badge: 'Save PKR 400',
        ingredients: ['Two regular pizzas', 'Large side'],
      },
      {
        name: 'Student Deals',
        description: 'A filling burger, fries and drink at a friendly demo price.',
        price: 790,
        badge: 'Student pick',
        ingredients: ['Chicken burger', 'Fries', 'Soft drink'],
      },
      {
        name: 'Special Combo Deals',
        description: 'A house mix of pizza slices, chicken bites, fries and dips.',
        price: 2490,
        oldPrice: 2790,
        badge: 'House special',
        ingredients: ['Pizza', 'Chicken bites', 'Fries', 'Dips'],
      },
    ],
  },
  {
    category: 'Sides & Add-ons',
    images: [
      'photo-1573080496219-bb080dd4f877',
      'photo-1576107232684-1279f390859f',
      'photo-1573080496219-bb080dd4f877',
    ],
    items: [
      {
        name: 'Extra Cheese',
        description: 'Add a generous sprinkle of melted mozzarella to your order.',
        price: 190,
        ingredients: ['Mozzarella'],
      },
      {
        name: 'Extra Chicken',
        description: 'Add a portion of tender seasoned chicken to your favourite dish.',
        price: 290,
        ingredients: ['Seasoned chicken'],
      },
      {
        name: 'Garlic Dip',
        description: 'A cool, creamy garlic dip made for sharing.',
        price: 100,
        ingredients: ['Garlic', 'Cream'],
      },
      {
        name: 'Mayo Dip',
        description: 'Smooth, classic mayonnaise dip in a handy portion.',
        price: 100,
        ingredients: ['Mayonnaise'],
      },
      {
        name: 'Special Sauce',
        description: 'Our signature tangy sauce, prepared fresh for your order.',
        price: 120,
        ingredients: ['House seasoning', 'Creamy base'],
      },
      {
        name: 'Regular Fries',
        description: 'A regular serving of hot, crisp golden fries.',
        price: 350,
        ingredients: ['Potatoes', 'House seasoning'],
      },
      {
        name: 'Large Fries',
        description: 'A larger serving of hot, crisp golden fries for the table.',
        price: 490,
        ingredients: ['Potatoes', 'House seasoning'],
      },
    ],
  },
  {
    category: 'Drinks',
    images: [
      'photo-1600271886742-f049cd451bba',
      'photo-1544145945-f90425340c7e',
      'photo-1513558161293-cdaf765edfd7',
    ],
    items: [
      {
        name: 'Pepsi',
        description: 'A chilled, fizzy classic served cold.',
        price: 150,
        ingredients: ['Carbonated soft drink'],
      },
      {
        name: '7UP',
        description: 'A crisp lemon-lime soft drink served chilled.',
        price: 150,
        ingredients: ['Carbonated soft drink'],
      },
      {
        name: 'Mirinda',
        description: 'A bright, fruity orange soft drink served cold.',
        price: 150,
        ingredients: ['Carbonated soft drink'],
      },
      {
        name: 'Mineral Water',
        description: 'A bottle of refreshing chilled drinking water.',
        price: 100,
        ingredients: ['Bottled water'],
      },
      {
        name: 'Fresh Lime',
        description: 'Freshly squeezed lime, lightly sweetened and served cold.',
        price: 250,
        ingredients: ['Fresh lime', 'Water'],
      },
      {
        name: 'Mint Margarita',
        description: 'A cooling blend of fresh mint and citrus over ice.',
        price: 350,
        badge: 'Customer favourite',
        ingredients: ['Fresh mint', 'Lime', 'Ice'],
      },
    ],
  },
  {
    category: 'Desserts',
    images: [
      'photo-1578985545062-69928b1d9587',
      'photo-1606313564200-e75d5e30476c',
      'photo-1571877227200-a0d98ea607e9',
    ],
    items: [
      {
        name: 'Brownie',
        description: 'A rich chocolate brownie with a soft, fudgy centre.',
        price: 390,
        ingredients: ['Chocolate', 'Cocoa'],
      },
      {
        name: 'Chocolate Cake',
        description: 'A tender chocolate cake finished with smooth chocolate icing.',
        price: 450,
        ingredients: ['Chocolate sponge', 'Chocolate icing'],
      },
      {
        name: 'Ice Cream',
        description: 'A cool scoop of creamy ice cream to round off your meal.',
        price: 250,
        ingredients: ['Cream', 'Milk'],
      },
    ],
  },
];

export const menuCategories = menuSections.map((section) => section.category);
export const categories = ['All dishes', ...menuCategories];
const vegetarianItems = new Set([
  'Stuff Crust Pizza',
  'Cheese Lover Pizza',
  'Alfredo Pasta',
  'Special Cheese Pasta',
  'French Fries',
  'Garlic Bread',
  'Extra Cheese',
  'Garlic Dip',
  'Mayo Dip',
  'Special Sauce',
  'Regular Fries',
  'Large Fries',
]);

export const products = menuSections.flatMap((section) =>
  section.items.map((item, index) => {
    const sizes = item.sizes || [];

    return {
      _id: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      name: item.name,
      description: item.description,
      price: sizes.length ? sizes[0].price : item.price,
      oldPrice: item.oldPrice || null,
      sizes,
      category: section.category,
      image: photo(section.images[index % section.images.length]),
      rating: 4.7 + ((index + section.category.length) % 4) * 0.1,
      reviews: 34 + ((index * 17 + section.category.length) % 165),
      badge: item.badge || '',
      featured: Boolean(item.featured),
      popularity: item.popularity || 68 + ((index * 7) % 25),
      spicyLevel: item.spicyLevel || 0,
      ingredients: item.ingredients || [],
      vegetarian: item.vegetarian ?? (
        ['Desserts', 'Drinks'].includes(section.category)
        || vegetarianItems.has(item.name)
      ),
      available: true,
    };
  }),
);

export const featuredProducts = products.filter((product) => product.featured);
