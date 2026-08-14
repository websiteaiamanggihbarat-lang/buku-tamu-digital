export default function AmbientBackground({ variant = 'normal' }) {
  const isSubtle = variant === 'subtle'

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    >
      {/* Blob 1: Primary Hijau (#2F6F4F) - Starts Top-Left (-10%, -10%), Travels Across Center (10s) */}
      <div className="absolute -top-[10%] -left-[10%] w-[500px] sm:w-[650px] h-[500px] sm:h-[650px] pointer-events-none">
        <div
          className={`w-full h-full rounded-full blur-[100px] blob-travel-green ${
            isSubtle ? 'bg-[#2F6F4F]/14' : 'bg-[#2F6F4F]/22'
          }`}
        />
      </div>

      {/* Blob 2: Secondary Coklat (#8A5A3C) - Starts Bottom-Right (-10%, -10%), Travels Opposite Center (12s) */}
      <div className="absolute -bottom-[10%] -right-[10%] w-[450px] sm:w-[600px] h-[450px] sm:h-[600px] pointer-events-none">
        <div
          className={`w-full h-full rounded-full blur-[100px] blob-travel-brown ${
            isSubtle ? 'bg-[#8A5A3C]/12' : 'bg-[#8A5A3C]/18'
          }`}
        />
      </div>

      {/* Blob 3: Accent Emas (#C89B3C) - Starts Top-Right (5%, 10%), Travels Wild Diagonal (14s) */}
      <div className="absolute top-[5%] right-[10%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] pointer-events-none">
        <div
          className={`w-full h-full rounded-full blur-[90px] blob-travel-gold ${
            isSubtle ? 'bg-[#C89B3C]/10' : 'bg-[#C89B3C]/16'
          }`}
        />
      </div>

      {/* Blob 4: Hijau Gelap (#255A40) - Starts Bottom-Left (0%, 10%), Travels Across Viewport (11s) */}
      <div className="absolute bottom-0 left-[10%] w-[300px] sm:w-[450px] h-[300px] sm:h-[450px] pointer-events-none">
        <div
          className={`w-full h-full rounded-full blur-[85px] blob-travel-fourth ${
            isSubtle ? 'bg-[#255A40]/9' : 'bg-[#255A40]/14'
          }`}
        />
      </div>
    </div>
  )
}
