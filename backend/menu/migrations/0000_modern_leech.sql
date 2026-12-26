CREATE SCHEMA "catalog";
--> statement-breakpoint
CREATE TABLE "catalog"."dishes" (
	"id" text PRIMARY KEY NOT NULL,
	"restaurant_id" text NOT NULL,
	"name" text NOT NULL,
	"veg_type" text NOT NULL,
	"jain_friendly" boolean NOT NULL,
	"spice_level" integer NOT NULL,
	"allergens" text[] NOT NULL,
	"price" integer NOT NULL,
	"prep_minutes" integer NOT NULL,
	"rating" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog"."import_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"checksum" text NOT NULL,
	"restaurants" integer NOT NULL,
	"dishes" integer NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog"."restaurants" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"cuisine" text NOT NULL,
	"description" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"rating" double precision NOT NULL,
	"open_hours" text NOT NULL,
	"is_open" boolean NOT NULL,
	"price_band" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog"."dishes" ADD CONSTRAINT "dishes_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "catalog"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dishes_restaurant_id_index" ON "catalog"."dishes" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "dishes_price_index" ON "catalog"."dishes" USING btree ("price");--> statement-breakpoint
CREATE INDEX "dishes_veg_type_index" ON "catalog"."dishes" USING btree ("veg_type");--> statement-breakpoint
CREATE INDEX "dishes_allergens_index" ON "catalog"."dishes" USING gin ("allergens");--> statement-breakpoint
CREATE INDEX "restaurants_city_cuisine_index" ON "catalog"."restaurants" USING btree ("city","cuisine");