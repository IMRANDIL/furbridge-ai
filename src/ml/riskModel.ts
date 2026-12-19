import * as ort from 'onnxruntime-web/wasm';

export type PetProfile = Record<string, string | number>;

interface ModelSchema {
  categorical_features: string[];
  categories: string[][];
  numerical_features: string[];
  encoded_dimension: number;
  input_name: string;
  output_name: string;
  positive_class_index: number;
}

const MODEL_DIR = `${import.meta.env.BASE_URL}models/`;

function encodeProfile(
  profile: PetProfile,
  schema: ModelSchema
): Float32Array {
  const values: number[] = [];

  schema.categorical_features.forEach((feature, index) => {
    const category = String(profile[feature]);

    for (const knownCategory of schema.categories[index]) {
      values.push(category === knownCategory ? 1 : 0);
    }
  });

  for (const feature of schema.numerical_features) {
    const value = Number(profile[feature]);

    if (!Number.isFinite(value)) {
      throw new Error(`Invalid numerical feature: ${feature}`);
    }

    values.push(value);
  }

  if (values.length !== schema.encoded_dimension) {
    throw new Error('Incorrect encoded input dimension');
  }

  return new Float32Array(values);
}

export async function createRiskPredictor() {
  ort.env.wasm.numThreads = 1;

  const response = await fetch(
    `${MODEL_DIR}furbridge_schema.json`
  );

  if (!response.ok) {
    throw new Error('Unable to load model schema');
  }

  const schema: ModelSchema = await response.json();

  const session = await ort.InferenceSession.create(
    `${MODEL_DIR}furbridge_web.onnx`,
    {
      executionProviders: ['wasm']
    }
  );

  return async function predictRisk(
    profile: PetProfile
  ): Promise<number> {
    const encoded = encodeProfile(profile, schema);

    const tensor = new ort.Tensor(
      'float32',
      encoded,
      [1, schema.encoded_dimension]
    );

    const results = await session.run({
      [schema.input_name]: tensor
    });

    const probabilities = results[schema.output_name];

    return Number(
      probabilities.data[schema.positive_class_index]
    );
  };
}
