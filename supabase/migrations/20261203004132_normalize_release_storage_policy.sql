-- The PROD bucket has its own authenticated read policy. Remove only the
-- obsolete DEV-bucket rule when no DEV bucket exists in this project.
-- On DEV this is a no-op; both environments retain private authenticated reads.
DO $release_storage$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'easyPatenteProd')
     AND NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'easypatente') THEN
    DROP POLICY IF EXISTS "auth read easypatente" ON storage.objects;
  END IF;
END;
$release_storage$;
