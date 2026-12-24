// Small vector illustrations keep the menu usable with no external photo service.
export function Dish({ category, name }: { category: string; name: string }) {
  const key = (category + " " + name).toLowerCase();
  const cold = /soda|cold|lassi|juice/.test(key);
  const rice = /rice|biryani/.test(name.toLowerCase());
  const cup = /beverage|drink|tea|coffee/.test(key);
  const bread = /naan|roti|bread/.test(name.toLowerCase());
  const sweet = /dessert|sweet|cake/.test(category.toLowerCase());
  const seed = Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0);
  const color = ["#db672e", "#be5426", "#df9732", "#94a343", "#eeac44"][
    seed % 5
  ];
  return (
    <svg aria-hidden="true" viewBox="0 0 160 100" className="dish">
      <ellipse
        cx="81"
        cy="83"
        rx={cup ? 32 : 60}
        ry="9"
        fill="#291e12"
        opacity=".09"
      />
      {cold ? (
        <g stroke="#55381f" strokeWidth="2.3" strokeLinejoin="round">
          <path d="M55 22h50l-6 57q-19 8-38 0Z" fill="#fff9ec" />
          <path
            d="M60 32h40l-5 43q-15 5-30 0Z"
            fill={
              key.includes("coffee")
                ? "#ab6436"
                : key.includes("soda")
                  ? "#c4d965"
                  : "#fce29d"
            }
            stroke="none"
          />
          <path
            d="M82 47l12-38 19 3"
            stroke="#dd5827"
            strokeWidth="4"
            fill="none"
          />
          <ellipse
            cx="80"
            cy="22"
            rx="25"
            ry="6"
            fill="#fff"
            fillOpacity=".6"
          />
          <path
            d="M68 35l3 32"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx="58"
            cy="23"
            r="11"
            fill={key.includes("soda") ? "#acbf47" : "#f28d48"}
          />
          <path d="M58 15v16m-8-8h16" stroke="#fffae8" />
        </g>
      ) : key.includes("brownie") ? (
        <g stroke="#623623" strokeWidth="2.4" strokeLinejoin="round">
          <ellipse cx="80" cy="65" rx="60" ry="20" fill="#fff9e4" />
          <path d="M37 42l56-15 33 14v24L72 78 37 64Z" fill="#a05533" />
          <path d="M37 42l35 15 54-16v24L72 78V57" fill="#693628" />
          <path d="M37 42l56-16 33 15-54 16Z" fill="#824323" />
          <path d="M59 39a21 21 0 0 1 42 0q-19 12-42 0" fill="#fff2c9" />
          <path
            d="M65 32l30-8-22 14 24-5"
            fill="none"
            stroke="#8e4c39"
            strokeWidth="3"
          />
        </g>
      ) : key.includes("sundae") ? (
        <g stroke="#55381f" strokeWidth="2">
          <path d="M80 60v22m-19 1h38" strokeWidth="5" />
          <circle cx="63" cy="40" r="18" fill="#f99794" />
          <circle cx="96" cy="40" r="18" fill="#bb724b" />
          <circle cx="80" cy="26" r="18" fill="#fff4c9" />
          <path d="M39 43h82q-41 54-82 0" fill="#8bbba2" />
          <circle cx="80" cy="11" r="6" fill="#cd4533" />
        </g>
      ) : cup ? (
        <g stroke="#5d4026" strokeWidth="2.3" strokeLinejoin="round">
          <path d="M101 36q35-5 20 20q-5 8-23 7" fill="none" strokeWidth="7" />
          <path d="M51 24h57l-5 47q-21 20-46 0Z" fill="#fef7db" />
          <ellipse cx="79.5" cy="24" rx="28" ry="9" fill={color} />
          <path
            d="M61 49q22 9 39 0M61 56q22 9 39 0"
            fill="none"
            stroke="#cd5625"
            strokeWidth="4"
          />
          <path
            d="M78 23q-6-10 0-18M90 21q-5-6 0-13"
            strokeOpacity=".5"
            fill="none"
          />
        </g>
      ) : (
        <g stroke="#55381f" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M23 46q9 44 57 43q47 0 57-43" fill="#fbf3cd" />
          <ellipse cx="80" cy="44" rx="58" ry="31" fill="#fffbee" />
          <ellipse
            cx="80"
            cy="44"
            rx="47"
            ry="23"
            fill={bread ? "#93b39a" : sweet ? "#ffcd73" : color}
          />
          {rice ? (
            <g>
              <path
                d="M37 51q41-70 86 0Q86 80 37 51Z"
                fill={key.includes("biryani") ? "#ffc267" : "#fff8d7"}
              />
              <path
                d="M50 49l6-4m5-11 7 5m8-12 6 5m19 17 8-3m-29 9 6 3m-20-6-5 4m31-17 4 3"
                stroke="#b47330"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          ) : bread ? (
            [0, 1, 2].map((i) => (
              <g key={i} transform={"rotate(" + (i * 28 - 27) + " 80 50)"}>
                <path
                  d="M44 62Q33 32 90 18Q132 16 101 49Q72 73 44 62"
                  fill="#ffda88"
                />
                <path
                  d="M54 54l6-3m25-17 5-2m-9 15 4-1m-16-7 3-2"
                  stroke="#c07742"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            ))
          ) : (
            Array.from({ length: 6 }, (_, i) => (
              <g
                key={i}
                transform={
                  "translate(" +
                  (52 + (i % 3) * 26 + (i % 2) * 3) +
                  " " +
                  (32 + Math.floor(i / 3) * 19) +
                  ") rotate(" +
                  (((seed * i) % 45) - 20) +
                  ")"
                }
              >
                {sweet ? (
                  <>
                    <circle
                      r="11"
                      fill={key.includes("jamun") ? "#924728" : "#fff2b7"}
                    />
                    <path d="M-5-4l6-2" stroke="#fff5db" />
                  </>
                ) : (
                  <rect
                    x="-10"
                    y="-9"
                    width="20"
                    height="17"
                    rx={seed % 2 ? 4 : 8}
                    fill={i % 2 ? "#ffcc71" : "#fbad50"}
                  />
                )}
              </g>
            ))
          )}
          <path
            d="M81 42Q81 20 61 25Q63 41 81 42Q87 21 101 26Q98 41 81 42"
            fill="#66903e"
          />
          <path
            d="M42 69q36 21 76 0"
            stroke="#376b56"
            fill="none"
            strokeWidth="4"
          />
        </g>
      )}
    </svg>
  );
}
