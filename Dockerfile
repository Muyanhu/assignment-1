FROM public.ecr.aws/docker/library/node:23

WORKDIR /app

# Clone from my GitHub repository when the build environment can reach GitHub.
# Otherwise fall back to the source files already in the local build context.
COPY package.json /tmp/source/package.json
COPY src/ /tmp/source/src/
RUN git clone https://github.com/Muyanhu/assignment-1 . || cp -a /tmp/source/. .

ENTRYPOINT ["node", "src/index.js"]