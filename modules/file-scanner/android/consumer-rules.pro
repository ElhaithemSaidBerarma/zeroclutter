# Release builds shrink code with R8. The archive libraries reference optional extras that aren't shipped:
# slf4j's logger binding (junrar), and the zstd / brotli / asm / OSGi extras (commons-compress). They are
# never called at runtime, so R8 may skip them.
-dontwarn org.slf4j.**
-dontwarn com.github.luben.zstd.**
-dontwarn org.brotli.dec.**
-dontwarn org.objectweb.asm.**
-dontwarn org.osgi.**
