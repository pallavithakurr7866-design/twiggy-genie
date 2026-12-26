CREATE SCHEMA "ordering";
--> statement-breakpoint
CREATE TABLE "ordering"."approvals" (
	"user_id" uuid NOT NULL,
	"signature" text NOT NULL,
	"total" integer NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	CONSTRAINT "approvals_user_id_signature_total_pk" PRIMARY KEY("user_id","signature","total")
);
--> statement-breakpoint
CREATE TABLE "ordering"."cart_items" (
	"user_id" uuid NOT NULL,
	"dish_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cart_items_user_id_dish_id_pk" PRIMARY KEY("user_id","dish_id")
);
--> statement-breakpoint
CREATE TABLE "ordering"."carts" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	"max_total" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ordering"."confirmations" (
	"hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"cart_version" integer NOT NULL,
	"profile_version" integer NOT NULL,
	"total" integer NOT NULL,
	"high_value_challenged" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"order_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ordering"."order_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"status" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ordering"."orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"restaurant_id" text NOT NULL,
	"restaurant_name" text NOT NULL,
	"total" integer NOT NULL,
	"status" text NOT NULL,
	"items" jsonb NOT NULL,
	"delivery_address" text NOT NULL,
	"eta_minutes" integer NOT NULL,
	"placed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"next_transition_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "ordering"."cart_items" ADD CONSTRAINT "cart_items_user_id_carts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "ordering"."carts"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ordering"."order_events" ADD CONSTRAINT "order_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "ordering"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "confirmations_user_id_index" ON "ordering"."confirmations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "order_events_order_id_index" ON "ordering"."order_events" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "orders_user_id_placed_at_index" ON "ordering"."orders" USING btree ("user_id","placed_at");--> statement-breakpoint
CREATE INDEX "orders_next_transition_at_index" ON "ordering"."orders" USING btree ("next_transition_at");