import requests
import json

def lambda_handler(event, context):
    """
    Lambda function to make a GET request to Google and return the status code and a snippet of the response.
    """
    try:
        response = requests.get('https://www.google.com')
        status_code = response.status_code
        response_body_snippet = response.text[:100] # Get first 100 characters of the response

        print(f"Request to Google successful. Status Code: {status_code}")
        print(f"Response Body Snippet: {response_body_snippet}")

        return {
            'statusCode': status_code,
            'body': json.dumps({
                'message': 'Request to Google successful',
                'status_code': status_code,
                'response_snippet': response_body_snippet
            })
        }
    except Exception as e:
        print(f"Error making request: {e}")
        return {
            'statusCode': 500,
            'body': json.dumps({
                'message': 'Error making request',
                'error': str(e)
            })
        }
