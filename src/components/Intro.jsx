import React, { useState } from "react";

function Intro({ enter, exiting }) {
  const [failed, setFailed] = useState(false);
  return (
    <main className={`intro${exiting ? " is-exiting" : ""}`}>
      <video
        className="intro-video"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={enter}
        onError={() => setFailed(true)}
        poster="/logo.jpeg"
      >
        <source src="/SAKI%20brand%20intro%20%282%29.mp4" type="video/mp4" />
      </video>
      {failed && (
        <div
          className="intro-fallback"
          style={{
            backgroundImage:
              "linear-gradient(#241b16aa,#241b1644),url(/logo.jpeg)",
          }}
        />
      )}
      <div className="intro-shade" />
      <img className="intro-logo" src="/logo.jpeg" />
      <div className="intro-copy">
        <span>SAKI</span>
        <p>By Women, For Women.</p>
        <button className="button" onClick={enter}>
          Enter SAKI <b>→</b>
        </button>
        <button className="skip" onClick={enter}>
          Skip intro
        </button>
      </div>
      <div className="intro-corner">A little something beautiful.</div>
    </main>
  );
}

export default Intro;
