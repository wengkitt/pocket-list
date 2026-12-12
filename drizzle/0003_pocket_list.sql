CREATE TABLE "places" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"localName" text,
	"country" text NOT NULL,
	"city" text NOT NULL,
	"area" text,
	"address" text NOT NULL,
	"category" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"source" text NOT NULL,
	"hours" text,
	"price" text,
	"specialty" text
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" text PRIMARY KEY NOT NULL,
	"placeId" text NOT NULL,
	"visited" date,
	"added" timestamp with time zone DEFAULT now() NOT NULL,
	"orders" jsonb NOT NULL,
	"note" text,
	"favourite" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_placeId_places_id_fk" FOREIGN KEY ("placeId") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;