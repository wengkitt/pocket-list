CREATE TABLE "restaurants" (
	"id" text PRIMARY KEY NOT NULL,
	"photo" integer NOT NULL,
	"name" text NOT NULL,
	"zh" text NOT NULL,
	"area" text NOT NULL,
	"category" text NOT NULL,
	"dish" text NOT NULL,
	"local" text NOT NULL,
	"street" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"source" text NOT NULL,
	"note" text NOT NULL,
	"tip" text NOT NULL
);
