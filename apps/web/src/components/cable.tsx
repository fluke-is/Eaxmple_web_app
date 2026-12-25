/** หัว RJ45 กับสาย 8 เส้นเรียงตาม T568B: ขาว-ส้ม ส้ม ขาว-เขียว น้ำเงิน ขาว-น้ำเงิน เขียว ขาว-น้ำตาล น้ำตาล */
const T568B = [
  { c: 0, solid: false }, { c: 0, solid: true }, { c: 1, solid: false }, { c: 2, solid: true },
  { c: 2, solid: false }, { c: 1, solid: true }, { c: 3, solid: false }, { c: 3, solid: true },
];

export function Cable() {
  return (
    <svg viewBox="0 0 520 400" className="h-auto w-full" role="img" aria-label="หัวสาย LAN ที่เห็นสายทองแดงแปดเส้นเรียงตามมาตรฐาน T568B">
      <defs>
        {[0, 1, 2, 3].map((c) => (
          <pattern key={c} id={`stripe${c}`} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="22" height="22" fill="var(--wire-white)" />
            <rect width="9" height="22" fill={`var(--w${c})`} />
          </pattern>
        ))}
      </defs>
      {/* ปลอกสาย */}
      <path d="M520 140H424c-18 0-26 12-26 26v68c0 14 8 26 26 26h96z" fill="var(--soft)" />
      <path d="M424 140c-18 0-26 12-26 26v68c0 14 8 26 26 26" fill="none" stroke="var(--ink)" strokeOpacity=".25" strokeWidth="6" />
      {/* สายบานจากปลอกเข้าหัว */}
      {T568B.map((w, i) => {
        const y = 60 + i * 40;
        const from = 168 + i * 9.2;
        return (
          <path
            key={i}
            d={`M404 ${from}C340 ${from} 330 ${y} 262 ${y}H76`}
            fill="none"
            stroke={w.solid ? `var(--w${w.c})` : `url(#stripe${w.c})`}
            strokeWidth="19"
          />
        );
      })}
      {/* หัวพลาสติกใส */}
      <path d="M28 26h216a14 14 0 0 1 14 14v320a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14V40a14 14 0 0 1 14-14z" fill="var(--panel)" fillOpacity=".38" stroke="var(--soft)" strokeWidth="3" />
      <path d="M196 26v348" stroke="var(--soft)" strokeWidth="3" strokeOpacity=".5" />
      {/* หน้าสัมผัสทอง */}
      {T568B.map((_, i) => <rect key={i} x="14" y={52 + i * 40} width="74" height="16" rx="2" fill="#d9a83a" stroke="#8c6a1c" strokeWidth="1.5" />)}
    </svg>
  );
}
