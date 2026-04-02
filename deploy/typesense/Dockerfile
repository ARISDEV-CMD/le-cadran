FROM typesense/typesense:30.1

EXPOSE 8108

ENTRYPOINT ["/bin/sh", "-lc"]
CMD ["mkdir -p ${TYPESENSE_DATA_DIR:-/data} && exec /opt/typesense-server --data-dir=${TYPESENSE_DATA_DIR:-/data} --api-key=${TYPESENSE_API_KEY:?TYPESENSE_API_KEY is required} --enable-cors --api-address=0.0.0.0 --api-port=${PORT:-8108}"]
