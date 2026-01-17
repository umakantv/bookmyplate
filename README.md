# BookMyPlate

> **Planned by you. Prepared by neighbors. Powered by tradition.**

BookMyPlate is a fullstack application that connects people with home-kitchens for pre-orders. Discover authentic home-cooked meals from talented home chefs in your neighborhood.

## Features

### For Customers
- **Browse Kitchens**: Discover home kitchens in your neighborhood
- **View Menus**: Browse available dishes with photos, descriptions, and pricing
- **Pre-order Meals**: Schedule your orders in advance
- **Profile Management**: Manage your profile, phone number, and delivery addresses
- **Order Tracking**: Track your order status from placement to delivery

### For Home Kitchen Owners
- **Kitchen Dashboard**: Manage your kitchen profile and settings
- **Menu Management**: Add, edit, and manage your dishes with photos
- **Pre-order Management**: View and manage incoming orders
- **Delivery Locations**: Define localities where you can deliver
- **Reviews**: View customer reviews and ratings

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **Styling**: Tailwind CSS v4, shadcn/ui components
- **Animation**: Framer Motion
- **Icons**: Lucide React
- **Database**: TypeORM with SQLite (development)
- **Authentication**: JWT-based with username/password
- **File Upload**: Custom multer-based storage with S3-like signed URL interface
- **Maps**: OpenStreetMap (Nominatim) for location search

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

1. Clone the repository
2. Install dependencies:
```bash
cd bookmyplate
npm install
```

3. Copy environment file:
```bash
cp .env.example .env
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Environment Variables

See `.env.example` for required environment variables:
- `DATABASE_PATH` - SQLite database path
- `JWT_SECRET` - Secret for JWT token signing
- `UPLOAD_DIR` - Directory for uploaded files
- `SIGNED_URL_SECRET` - Secret for signed URL generation

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   ├── browse/            # Customer browse page
│   ├── dashboard/         # Kitchen owner dashboard
│   ├── kitchen/           # Individual kitchen pages
│   ├── login/             # Login page
│   ├── orders/            # Customer orders
│   ├── profile/           # Customer profile
│   └── signup/            # Signup page
├── components/            # React components
│   ├── common/           # Shared components
│   ├── layout/           # Layout components
│   ├── maps/             # Map components
│   └── ui/               # shadcn/ui components
├── entities/             # TypeORM entities
├── hooks/                # Custom React hooks
├── lib/                  # Utility libraries
├── providers/            # React context providers
└── types/                # TypeScript types
```

## API Routes

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/profile` - Get user profile
- `PATCH /api/users/profile` - Update user profile
- `GET /api/users/addresses` - Get user addresses
- `POST /api/users/addresses` - Create address
- `PATCH /api/users/addresses/[id]` - Update address
- `DELETE /api/users/addresses/[id]` - Delete address

### Kitchens
- `GET /api/kitchens` - List all kitchens
- `GET /api/kitchens/[id]` - Get kitchen details
- `GET /api/kitchens/me` - Get own kitchen
- `PATCH /api/kitchens/me` - Update own kitchen
- `GET /api/kitchens/delivery-locations` - Get delivery locations
- `PUT /api/kitchens/delivery-locations` - Update delivery locations

### Menus
- `GET /api/menus` - List menus
- `POST /api/menus` - Create menu item
- `GET /api/menus/[id]` - Get menu item
- `PATCH /api/menus/[id]` - Update menu item
- `DELETE /api/menus/[id]` - Delete menu item

### Orders
- `GET /api/orders` - List orders
- `POST /api/orders` - Create order
- `GET /api/orders/[id]` - Get order
- `PATCH /api/orders/[id]` - Update order status

### File Upload
- `POST /api/signed-url` - Get signed upload URL
- `POST /api/upload` - Upload file using signed URL

## Theme

The app supports three theme modes:
- **Light** - Light color scheme
- **Dark** - Dark color scheme  
- **System** - Follows system preference (default)

Use the theme toggle in the header to switch between themes.

## Design Principles

- **No gaps between cards** in grid layouts for a seamless browsing experience
- **Ample padding inside cards** for readability
- **Warm color scheme** with orange/terracotta primary colors fitting the food/home theme
- **Responsive design** optimized for mobile, tablet, and desktop
- **Smooth animations** using Framer Motion for delightful interactions

## License

MIT
