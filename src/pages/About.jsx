import React from "react";
import { Link } from "react-router-dom";

function About() {
  return (
    <main className="page story">
      <span className="eyebrow">A NOTE FROM SAKI</span>
      <h1>
        Created with love,
        <br />
        <em>for the little things.</em>
      </h1>
      <p>
        We believe the smallest details can make a woman feel special. SAKI is a
        space for thoughtful accessories, joyful jewellery and hampers made to
        celebrate her — whoever she is, wherever she’s going.
      </p>
      <p>By Women, For Women.</p>
      <Link className="button olive" to="/shop">
        Find your little something →
      </Link>
    </main>
  );
}

export default About;
