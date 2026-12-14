import React from "react";
import { useParams } from "react-router-dom";
import Shop from "./Shop.jsx";

function Category() {
  const { category } = useParams();
  return <Shop categoryOverride={decodeURIComponent(category || "")} />;
}

export default Category;
