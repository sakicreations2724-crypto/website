import React, { useState } from "react";

function ProductGallery({ images, name }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="product-gallery">
      <img src={images[index].url} alt={`${name} photo ${index + 1}`} />
      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((x, i) => (
            <button
              className={index === i ? "active" : ""}
              key={x.url || i}
              onClick={() => setIndex(i)}
            >
              <img src={x.url} alt={`${name} view ${i + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProductGallery;
