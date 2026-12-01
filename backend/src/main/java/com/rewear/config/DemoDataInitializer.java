package com.rewear.config;

import com.rewear.auth.UserAccount;
import com.rewear.auth.UserAccountRepository;
import com.rewear.listing.Listing;
import com.rewear.listing.ListingAudience;
import com.rewear.listing.ListingCategory;
import com.rewear.listing.ListingCondition;
import com.rewear.listing.ListingRepository;
import com.rewear.listing.ListingSubcategory;
import com.rewear.listing.ListingType;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Configuration
public class DemoDataInitializer {
    private static final List<String> SELLER_NAMES = List.of(
            "Mina's Rewear Closet",
            "Joon's Second Story",
            "Hana Vintage Finds",
            "Studio Second Stitch",
            "Campus Closet Seoul"
    );

    private static final List<SampleProduct> SAMPLE_PRODUCTS = List.of(
            p("Nike Club Fleece Oversized Hoodie", "Soft brushed fleece hoodie with a relaxed shoulder and roomy front pocket. Washed carefully; light natural wear, no stains.", 0, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.HOODIE, "Nike", "Black", "M", ListingCondition.GOOD, 32000, "Seoul"),
            p("Uniqlo U Boxy Pullover Hoodie", "A sturdy cotton-blend pullover in a muted oat shade. The cuffs and hem are in good shape, with a small mark noted in the photos.", 1, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.HOODIE, "Uniqlo U", "Oatmeal", "L", ListingCondition.GOOD, 26000, "Incheon"),
            p("Carhartt WIP Chase Hoodie", "Midweight cotton hoodie in forest green with a small embroidered logo. Gently worn and still soft inside.", 3, ListingAudience.UNISEX, ListingCategory.TOPS, ListingSubcategory.HOODIE, "Carhartt WIP", "Forest green", "L", ListingCondition.LIKE_NEW, 48000, "Seoul"),
            p("Adidas Essentials 3-Stripes Hoodie", "Classic sports hoodie in charcoal with clean drawcords and intact pocket seams. A comfortable everyday layer.", 2, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.HOODIE, "Adidas", "Charcoal", "XL", ListingCondition.GOOD, 29000, "Busan"),
            p("Organic Cotton Zip Hoodie", "Lightweight zip-through hoodie in dusty rose, made for layering. The zipper runs smoothly and the fabric has no holes.", 4, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.HOODIE, "Muji", "Dusty rose", "S", ListingCondition.LIKE_NEW, 22000, "Daejeon"),
            p("Uniqlo Supima Cotton Crew Tee", "Soft Supima cotton crew-neck tee in white. Recently washed and folded; a dependable basic with plenty of wear left.", 0, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.T_SHIRT, "Uniqlo", "White", "S", ListingCondition.GOOD, 9000, "Seoul"),
            p("Stüssy Stock Logo T-Shirt", "Relaxed black graphic tee with a subtle chest logo. The print is intact and the cotton has softened nicely over time.", 1, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.T_SHIRT, "Stüssy", "Black", "L", ListingCondition.GOOD, 28000, "Incheon"),
            p("H&M Heavyweight Boxy T-Shirt", "A sturdy boxy-fit tee in washed blue, easy to style with jeans or shorts. No visible damage; relaxed second-hand condition.", 2, ListingAudience.UNISEX, ListingCategory.TOPS, ListingSubcategory.T_SHIRT, "H&M", "Washed blue", "M", ListingCondition.GOOD, 8000, "Busan"),
            p("Nike Sportswear Graphic Tee", "Lightweight cotton tee with a small tonal front graphic. Kept in a smoke-free home and ready for another wardrobe.", 3, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.T_SHIRT, "Nike", "Light grey", "XL", ListingCondition.LIKE_NEW, 15000, "Seoul"),
            p("COS Clean Cut Cotton Tee", "Minimal cream T-shirt with a structured neckline and straight fit. Excellent condition with no fading or pilling.", 4, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.T_SHIRT, "COS", "Cream", "M", ListingCondition.LIKE_NEW, 24000, "Daejeon"),
            p("Linen Blend Relaxed Button Shirt", "Breathable sand-colored linen blend with a relaxed collar and button cuffs. Naturally creased texture; freshly cleaned.", 0, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.SHIRT, "Zara", "Sand", "M", ListingCondition.GOOD, 18000, "Seoul"),
            p("Oxford Cloth Button-Down Shirt", "Classic pale-blue Oxford shirt with a neat button-down collar. Cuffs are clean and all buttons are present.", 1, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.SHIRT, "Uniqlo", "Pale blue", "L", ListingCondition.LIKE_NEW, 21000, "Incheon"),
            p("Vintage Flannel Check Shirt", "Warm brushed flannel in navy and burgundy checks. A relaxed overshirt with one tiny repaired stitch near the hem.", 2, ListingAudience.UNISEX, ListingCategory.TOPS, ListingSubcategory.SHIRT, "Gap", "Navy plaid", "L", ListingCondition.GOOD, 19000, "Busan"),
            p("Silk Touch Workwear Blouse", "A fluid charcoal button blouse with a softly draped fit, suitable for work or weekends. No pulls or loose seams.", 4, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.SHIRT, "Theory", "Charcoal", "S", ListingCondition.LIKE_NEW, 36000, "Daejeon"),
            p("Linen Blend Shirt Dress", "A relaxed knee-length shirt dress with a removable waist tie and practical pockets. Breathable fabric, freshly cleaned, and easy to layer.", 0, ListingAudience.WOMENS, ListingCategory.DRESSES, ListingSubcategory.DRESS, "Uniqlo", "Sage", "M", ListingCondition.LIKE_NEW, 31000, "Seoul"),
            p("Merino Crewneck Sweater", "Fine-gauge merino wool in a deep navy shade. Warm without bulk; professionally cleaned and stored flat.", 0, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.SWEATER, "Uniqlo", "Navy", "M", ListingCondition.LIKE_NEW, 29000, "Seoul"),
            p("Cable Knit Fisherman Sweater", "Textured cream cable knit with a comfortable straight fit. Gently worn, with clean cuffs and no snags.", 1, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.SWEATER, "L.L.Bean", "Ivory", "L", ListingCondition.GOOD, 42000, "Incheon"),
            p("Cashmere Blend V-Neck", "Soft burgundy cashmere blend with a flattering V neckline. Light pilling has been removed; fabric remains soft.", 3, ListingAudience.WOMENS, ListingCategory.TOPS, ListingSubcategory.SWEATER, "J.Crew", "Burgundy", "S", ListingCondition.GOOD, 39000, "Seoul"),
            p("Ribbed Cotton Quarter-Zip Knit", "A charcoal ribbed knit with a working quarter zip and a tidy stand collar. Easy mid-season layer in very good condition.", 4, ListingAudience.MENS, ListingCategory.TOPS, ListingSubcategory.SWEATER, "Massimo Dutti", "Charcoal", "M", ListingCondition.LIKE_NEW, 34000, "Daejeon"),
            p("Levi's 501 Straight Jeans", "Iconic straight-leg denim in a medium vintage wash. The hem is intact and the fit is true to the tag size.", 1, ListingAudience.MENS, ListingCategory.BOTTOMS, ListingSubcategory.JEANS, "Levi's", "Medium blue", "32", ListingCondition.GOOD, 39000, "Incheon"),
            p("High-Rise Mom Jeans", "Comfortable high-rise denim with a tapered leg and soft broken-in feel. No holes; lightly faded at the knees.", 0, ListingAudience.WOMENS, ListingCategory.BOTTOMS, ListingSubcategory.JEANS, "Levi's", "Light blue", "28", ListingCondition.GOOD, 35000, "Seoul"),
            p("Relaxed Carpenter Jeans", "Dark indigo carpenter-style jeans with useful side pockets and a relaxed straight leg. Clean and ready to wear.", 3, ListingAudience.UNISEX, ListingCategory.BOTTOMS, ListingSubcategory.JEANS, "Dickies", "Dark indigo", "30", ListingCondition.LIKE_NEW, 44000, "Seoul"),
            p("Wide-Leg Pleated Trousers", "Drapey black trousers with front pleats and a high waist. A versatile work-to-weekend piece in excellent condition.", 2, ListingAudience.WOMENS, ListingCategory.BOTTOMS, ListingSubcategory.PANTS, "COS", "Black", "M", ListingCondition.LIKE_NEW, 33000, "Busan"),
            p("Chino Straight-Fit Pants", "Classic stone chinos with a straight leg, sturdy cotton twill, and intact pockets. Minor softening from wear.", 1, ListingAudience.MENS, ListingCategory.BOTTOMS, ListingSubcategory.PANTS, "Dockers", "Stone", "34", ListingCondition.GOOD, 24000, "Incheon"),
            p("Nylon Track Pants", "Lightweight tapered track pants with an elastic waist and side stripes. Great for travel, with the drawstring included.", 4, ListingAudience.UNISEX, ListingCategory.BOTTOMS, ListingSubcategory.PANTS, "Adidas", "Black", "L", ListingCondition.GOOD, 17000, "Daejeon"),
            p("Pleated A-Line Midi Skirt", "A fluid midi skirt with a comfortable high waist and neatly pressed pleats. The lining is intact and the fabric moves beautifully.", 2, ListingAudience.WOMENS, ListingCategory.BOTTOMS, ListingSubcategory.SKIRT, "Zara", "Deep plum", "S", ListingCondition.LIKE_NEW, 23000, "Busan"),
            p("Reworked Cropped Denim Jacket", "A sturdy blue denim jacket refreshed with hand-stitched contrast patches by our studio. One of a kind and fully wearable.", 3, ListingAudience.WOMENS, ListingCategory.OUTERWEAR, ListingSubcategory.JACKET, "Levi's", "Mid blue", "M", ListingCondition.GOOD, 56000, "Seoul"),
            p("Patagonia Better Sweater Jacket", "Warm recycled-poly fleece with a full zip and stand collar. Pockets zip securely; clean, well-cared-for condition.", 1, ListingAudience.MENS, ListingCategory.OUTERWEAR, ListingSubcategory.JACKET, "Patagonia", "Navy", "L", ListingCondition.LIKE_NEW, 68000, "Incheon"),
            p("Vintage Suede-Feel Bomber", "Soft olive bomber with ribbed cuffs and a smooth lining. The shell is clean and the zipper works as it should.", 2, ListingAudience.UNISEX, ListingCategory.OUTERWEAR, ListingSubcategory.JACKET, "Zara", "Olive", "M", ListingCondition.GOOD, 37000, "Busan"),
            p("Lightweight Packable Windbreaker", "A compact, water-resistant windbreaker in bright cobalt. Packs into its own pocket and is ideal for spring walks.", 4, ListingAudience.MENS, ListingCategory.OUTERWEAR, ListingSubcategory.JACKET, "The North Face", "Cobalt", "XL", ListingCondition.GOOD, 45000, "Daejeon"),
            p("Wool Blend Wrap Coat", "Elegant camel wrap coat with a removable belt and smooth lining. Recently dry-cleaned; no missing buttons.", 0, ListingAudience.WOMENS, ListingCategory.OUTERWEAR, ListingSubcategory.COAT, "Max Mara", "Camel", "M", ListingCondition.GOOD, 98000, "Seoul"),
            p("Single-Breasted Wool Overcoat", "A clean charcoal overcoat with a comfortable tailored shape. Wool-rich fabric, intact lining, and spare button included.", 1, ListingAudience.MENS, ListingCategory.OUTERWEAR, ListingSubcategory.COAT, "Uniqlo", "Charcoal", "L", ListingCondition.LIKE_NEW, 72000, "Incheon"),
            p("Quilted Longline Winter Coat", "Warm longline puffer with a high collar and secure zip pockets. Gently worn and freshly cleaned before listing.", 2, ListingAudience.WOMENS, ListingCategory.OUTERWEAR, ListingSubcategory.COAT, "Uniqlo", "Cream", "L", ListingCondition.GOOD, 49000, "Busan"),
            p("Classic Navy Peacoat", "A structured double-breasted peacoat with a wool blend shell and a timeless navy finish. Minor wear at the cuff edges.", 3, ListingAudience.MENS, ListingCategory.OUTERWEAR, ListingSubcategory.COAT, "GAP", "Navy", "M", ListingCondition.GOOD, 53000, "Seoul"),
            p("Converse Chuck 70 High Tops", "Canvas high tops in off-white with clean laces and lightly worn soles. No tears; comfortable everyday pair.", 0, ListingAudience.UNISEX, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Converse", "Off-white", "240", ListingCondition.GOOD, 39000, "Seoul"),
            p("New Balance 574 Sneakers", "Classic grey suede-and-mesh runners with supportive cushioning. Cleaned by hand; normal sole wear from regular use.", 1, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "New Balance", "Grey", "270", ListingCondition.GOOD, 52000, "Incheon"),
            p("Adidas Samba OG Trainers", "Low-profile leather trainers in white with black stripes. Very good shape, with original insoles and tidy stitching.", 2, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Adidas", "White and black", "235", ListingCondition.LIKE_NEW, 61000, "Busan"),
            p("Nike Air Force 1 Low", "White leather low-tops with a classic profile and clean laces. Light creasing on the toe box; soles remain sturdy.", 3, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Nike", "White", "275", ListingCondition.GOOD, 57000, "Seoul"),
            p("Leather Loafers with Gold Detail", "Polished black leather loafers with a simple gold-tone accent. Soles are in good condition and the leather has been conditioned.", 4, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Massimo Dutti", "Black", "240", ListingCondition.LIKE_NEW, 46000, "Daejeon"),
            p("Trail Running Shoes", "Breathable trail shoes with grippy tread and quick-lace toggles. Cleaned after use; plenty of life left for outdoor routes.", 1, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Salomon", "Dark green", "280", ListingCondition.GOOD, 64000, "Incheon"),
            p("Canvas Market Tote", "A durable natural-canvas tote with reinforced handles and a roomy interior. Clean, simple, and ready for daily errands.", 0, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.BAG, "Baggu", "Natural", "One size", ListingCondition.LIKE_NEW, 18000, "Seoul"),
            p("Leather Crossbody Bag", "Compact black crossbody in supple leather with an adjustable strap and secure zip. Light surface marks add gentle character.", 2, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.BAG, "Coach", "Black", "One size", ListingCondition.GOOD, 59000, "Busan"),
            p("Vintage Nylon Daypack", "Lightweight navy daypack with a padded sleeve and smooth zippers. All buckles work; interior is clean.", 3, ListingAudience.UNISEX, ListingCategory.ACCESSORIES, ListingSubcategory.BAG, "Eastpak", "Navy", "One size", ListingCondition.GOOD, 27000, "Seoul"),
            p("Minimalist Leather Card Holder", "Slim cognac card holder with four card slots. The leather is softly broken in and the stitching remains secure.", 1, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Fossil", "Cognac", "One size", ListingCondition.GOOD, 16000, "Incheon"),
            p("Woven Cotton Baseball Cap", "Everyday six-panel cap in washed olive cotton with an adjustable back strap. Freshly cleaned and ready to wear.", 4, ListingAudience.UNISEX, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "New Era", "Olive", "One size", ListingCondition.LIKE_NEW, 14000, "Daejeon"),
            p("Merino Wool Ribbed Scarf", "Soft charcoal merino scarf with a classic ribbed texture. No snags or pulls; stored in a smoke-free home.", 0, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Acne Studios", "Charcoal", "One size", ListingCondition.GOOD, 32000, "Seoul"),
            p("Reversible Leather Belt", "A versatile reversible belt with black and brown sides and a brushed metal buckle. Light wear on the buckle only.", 1, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Montblanc", "Black and brown", "95 cm", ListingCondition.GOOD, 41000, "Incheon"),
            p("Silver Tone Chain Necklace", "A delicate silver-tone chain with a small pendant and secure clasp. Gently worn and polished before listing.", 2, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Swarovski", "Silver", "One size", ListingCondition.LIKE_NEW, 22000, "Busan"),
            p("Classic Digital Watch", "Reliable digital watch with alarm, stopwatch, and an adjustable resin strap. Battery replaced recently; all buttons work.", 3, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Casio", "Black", "One size", ListingCondition.GOOD, 25000, "Seoul"),
            p("Soft Cotton Beanie", "Warm rib-knit beanie in heather grey. Stretchy, clean, and easy to pair with winter coats.", 4, ListingAudience.UNISEX, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Carhartt", "Heather grey", "One size", ListingCondition.LIKE_NEW, 17000, "Daejeon"),
            p("Silk Print Square Scarf", "A lightweight square scarf with a muted botanical print and neatly rolled edges. No snags or discoloration.", 0, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Unbranded", "Sage and cream", "One size", ListingCondition.LIKE_NEW, 19000, "Seoul"),
            p("Recycled Nylon Sling Bag", "Compact recycled-nylon sling with an adjustable strap and two useful compartments. Zippers glide smoothly.", 3, ListingAudience.UNISEX, ListingCategory.ACCESSORIES, ListingSubcategory.BAG, "Patagonia", "Rust", "One size", ListingCondition.GOOD, 35000, "Seoul"),
            p("Vintage Leather Derby Shoes", "Well-made brown leather derby shoes with classic lacing and sturdy soles. Professionally polished; normal creasing.", 1, ListingAudience.MENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Clarks", "Brown", "270", ListingCondition.GOOD, 48000, "Incheon"),
            p("Ballet Flats in Soft Leather", "Simple black leather flats with cushioned insoles and gently worn soles. Cleaned and stored with shoe trees.", 2, ListingAudience.WOMENS, ListingCategory.ACCESSORIES, ListingSubcategory.SHOES, "Repetto", "Black", "240", ListingCondition.GOOD, 55000, "Busan"),
            p("Cotton Twill Bucket Hat", "A practical cotton bucket hat in stone beige with a flexible brim. Lightly used and freshly washed.", 4, ListingAudience.UNISEX, ListingCategory.ACCESSORIES, ListingSubcategory.ACCESSORY, "Uniqlo", "Stone beige", "M", ListingCondition.LIKE_NEW, 11000, "Daejeon")
    );

    @Bean
    ApplicationRunner seedDemoListings(
            ListingRepository listingRepository,
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            if (listingRepository.count() == 0) {
                seedOriginalCatalog(listingRepository);
            }

            List<UserAccount> sellers = seedSellers(userAccountRepository, passwordEncoder);
            Set<String> existingTitles = new HashSet<>();
            listingRepository.findAll().forEach(listing -> existingTitles.add(listing.getTitle()));

            List<Listing> missingProducts = new ArrayList<>();
            for (SampleProduct product : SAMPLE_PRODUCTS) {
                if (existingTitles.add(product.title())) {
                    UserAccount seller = sellers.get(product.sellerIndex());
                    missingProducts.add(new Listing(
                            product.title(),
                            product.description(),
                            seller.getName(),
                            product.category(),
                            product.subcategory(),
                            product.audience(),
                            product.brand(),
                            product.color(),
                            product.size(),
                            product.condition(),
                            BigDecimal.valueOf(product.price()),
                            ListingType.SALE,
                            imageFor(product.subcategory()),
                            product.location(),
                            seller
                    ));
                }
            }
            if (!missingProducts.isEmpty()) {
                listingRepository.saveAll(missingProducts);
            }
        };
    }

    private List<UserAccount> seedSellers(UserAccountRepository repository, PasswordEncoder passwordEncoder) {
        List<UserAccount> sellers = new ArrayList<>();
        for (int index = 0; index < SELLER_NAMES.size(); index++) {
            String email = "sample-seller-" + (index + 1) + "@rewear.example";
            String name = SELLER_NAMES.get(index);
            UserAccount seller = repository.findByEmail(email).orElseGet(() ->
                    repository.save(new UserAccount(
                            name,
                            email,
                            passwordEncoder.encode(UUID.randomUUID().toString())
                    )));
            sellers.add(seller);
        }
        return sellers;
    }

    private void seedOriginalCatalog(ListingRepository repository) {
        repository.saveAll(List.of(
                new Listing(
                        "The everyday linen shirt",
                        "Easy, breathable linen with plenty of life left. A relaxed fit for all seasons.",
                        "Mina's closet",
                        ListingCategory.TOPS,
                        "M",
                        ListingCondition.LIKE_NEW,
                        new BigDecimal("24000.00"),
                        ListingType.SALE,
                        "https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=900&q=85",
                        "Seoul"
                ),
                new Listing(
                        "Reworked denim jacket",
                        "A pre-loved denim jacket refreshed with hand-stitched details by a local maker.",
                        "Studio Again",
                        ListingCategory.OUTERWEAR,
                        "L",
                        ListingCondition.GOOD,
                        new BigDecimal("58000.00"),
                        ListingType.SALE,
                        "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=900&q=85",
                        "Seoul"
                ),
                new Listing(
                        "Make it yours: denim redesign",
                        "Turn your old jeans into a one-of-a-kind tote or patchwork skirt. Bring your own denim.",
                        "Threadkind Studio",
                        ListingCategory.BOTTOMS,
                        "Custom",
                        ListingCondition.REWORKABLE,
                        new BigDecimal("35000.00"),
                        ListingType.REDESIGN,
                        "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=85",
                        "Seoul"
                ),
                new Listing(
                        "Soft knit, second season",
                        "A cozy knit in a muted green, ready for another winter. No visible wear.",
                        "Jae",
                        ListingCategory.TOPS,
                        "S",
                        ListingCondition.GOOD,
                        new BigDecimal("29000.00"),
                        ListingType.SALE,
                        "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85",
                        "Incheon"
                ),
                new Listing(
                        "A new shape for your old coat",
                        "Designer service: adjust the silhouette, replace buttons, or add a new lining to a coat you already own.",
                        "Soo Reworks",
                        ListingCategory.OUTERWEAR,
                        "Custom",
                        ListingCondition.REWORKABLE,
                        new BigDecimal("42000.00"),
                        ListingType.REDESIGN,
                        "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85",
                        "Seoul"
                ),
                new Listing(
                        "Weekend cotton dress",
                        "A gently loved cotton dress in a warm neutral. Washed and ready to wear.",
                        "Hana",
                        ListingCategory.DRESSES,
                        "M",
                        ListingCondition.LIKE_NEW,
                        new BigDecimal("31000.00"),
                        ListingType.SALE,
                        "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85",
                        "Busan"
                )
        ));
    }

    private static String imageFor(ListingSubcategory subcategory) {
        String imageId = switch (subcategory) {
            case HOODIE -> "photo-1556821840-3a63f95609a7";
            case T_SHIRT -> "photo-1521572163474-6864f9cf17ab";
            case SHIRT -> "photo-1596755094514-f87e34085b2c";
            case SWEATER -> "photo-1576566588028-4147f3842f27";
            case PANTS, JEANS -> "photo-1542272604-787c3835535d";
            case JACKET -> "photo-1551028719-00167b16eac5";
            case COAT -> "photo-1539533018447-63fcce2678e3";
            case SHOES -> "photo-1542291026-7eec264c27ff";
            case BAG -> "photo-1548036328-c9fa89d128fa";
            case SKIRT, DRESS, ACCESSORY -> "photo-1483985988355-763728e1935b";
        };
        return "https://images.unsplash.com/" + imageId + "?auto=format&fit=crop&w=900&q=85";
    }

    private static SampleProduct p(
            String title,
            String description,
            int sellerIndex,
            ListingAudience audience,
            ListingCategory category,
            ListingSubcategory subcategory,
            String brand,
            String color,
            String size,
            ListingCondition condition,
            int price,
            String location
    ) {
        return new SampleProduct(title, description, sellerIndex, audience, category, subcategory,
                brand, color, size, condition, price, location);
    }

    private record SampleProduct(
            String title,
            String description,
            int sellerIndex,
            ListingAudience audience,
            ListingCategory category,
            ListingSubcategory subcategory,
            String brand,
            String color,
            String size,
            ListingCondition condition,
            int price,
            String location
    ) {
    }
}
