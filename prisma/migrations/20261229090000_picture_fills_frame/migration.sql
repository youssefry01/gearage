-- A scene that fills its frame (a desk, a close-up) is shown edge to edge; a studio picture on white keeps space around it.
ALTER TABLE "product_image" ADD COLUMN "fillsFrame" BOOLEAN NOT NULL DEFAULT false;
