CREATE TABLE "reviewed_opinions" (
	"id" text PRIMARY KEY NOT NULL,
	"restaurantId" text NOT NULL,
	"url" text NOT NULL,
	"verdict" text NOT NULL,
	"summary" text NOT NULL,
	"posted" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reviewed_opinions" ADD CONSTRAINT "reviewed_opinions_restaurantId_restaurants_id_fk" FOREIGN KEY ("restaurantId") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;