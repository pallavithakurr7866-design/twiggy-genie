CREATE TABLE "ordering"."group_items" (
	"code" text NOT NULL,
	"user_id" uuid NOT NULL,
	"member_name" text NOT NULL,
	"dish_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "group_items_code_user_id_dish_id_pk" PRIMARY KEY("code","user_id","dish_id")
);
--> statement-breakpoint
CREATE TABLE "ordering"."group_orders" (
	"code" text PRIMARY KEY NOT NULL,
	"host_id" uuid NOT NULL,
	"city" text NOT NULL,
	"restaurant_id" text,
	"version" integer DEFAULT 0 NOT NULL,
	"confirmation" jsonb,
	"order_id" uuid,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ordering"."group_items" ADD CONSTRAINT "group_items_code_group_orders_code_fk" FOREIGN KEY ("code") REFERENCES "ordering"."group_orders"("code") ON DELETE cascade ON UPDATE no action;